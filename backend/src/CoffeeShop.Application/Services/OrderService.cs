using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Enums;

namespace CoffeeShop.Application.Services;

public class OrderService(
    IOrderRepository orderRepository,
    IMenuRepository menuRepository,
    IUserRepository userRepository,
    IUnitOfWork unitOfWork,
    IOrderNotifier orderNotifier)
{
    public async Task<OrderDto> CreateOrderAsync(CreateOrderRequest request, Guid? userId, CancellationToken ct = default)
    {
        if (request.Items is null || request.Items.Count == 0)
            throw new AppException("Order must contain at least one item.");

        if (request.OrderType == OrderType.DineIn && request.TableId is null)
            throw new AppException("TableId is required for Dine-In orders.");

        if (request.OrderType == OrderType.Delivery && string.IsNullOrWhiteSpace(request.DeliveryAddress))
            throw new AppException("Delivery address is required for Delivery orders.");

        var variantIds = request.Items.Select(i => i.ProductVariantId).Distinct().ToList();
        var variants = await menuRepository.GetVariantsByIdsAsync(variantIds, ct);
        var variantMap = variants.ToDictionary(v => v.Id);

        var allToppingIds = request.Items
            .Where(i => i.ToppingIds is not null)
            .SelectMany(i => i.ToppingIds!)
            .Distinct()
            .ToList();
        var toppings = await menuRepository.GetToppingsByIdsAsync(allToppingIds, ct);
        var toppingMap = toppings.ToDictionary(t => t.Id);

        await unitOfWork.BeginTransactionAsync(ct);
        try
        {
            CafeTable? table = null;
            if (request.TableId is not null)
            {
                table = await orderRepository.GetTableByIdAsync(request.TableId.Value, ct)
                    ?? throw new AppException("Selected table not found.", 404);
                table.Status = TableStatus.Occupied;
            }

            var orderItems = new List<OrderItem>();
            decimal subTotal = 0;

            foreach (var reqItem in request.Items)
            {
                if (reqItem.Quantity <= 0)
                    throw new AppException("Item quantity must be greater than zero.");

                if (!variantMap.TryGetValue(reqItem.ProductVariantId, out var variant) || !variant.Product.IsAvailable)
                    throw new AppException("Selected product variant is unavailable.", 400);

                var itemToppings = new List<OrderItemTopping>();
                decimal toppingsPrice = 0;

                if (reqItem.ToppingIds is not null)
                {
                    foreach (var toppingId in reqItem.ToppingIds.Distinct())
                    {
                        if (!toppingMap.TryGetValue(toppingId, out var topping) || !topping.IsAvailable)
                            throw new AppException("Selected topping is unavailable.", 400);

                        toppingsPrice += topping.Price;
                        itemToppings.Add(new OrderItemTopping
                        {
                            ToppingId = topping.Id,
                            ToppingName = topping.Name,
                            ToppingPrice = topping.Price
                        });
                    }
                }

                var unitTotal = variant.Price + toppingsPrice;
                subTotal += unitTotal * reqItem.Quantity;

                orderItems.Add(new OrderItem
                {
                    ProductVariantId = variant.Id,
                    ProductName = variant.Product.Name,
                    SizeName = variant.SizeName,
                    UnitPrice = variant.Price,
                    Quantity = reqItem.Quantity,
                    IceLevel = Math.Clamp(reqItem.IceLevel, 0, 100),
                    SugarLevel = Math.Clamp(reqItem.SugarLevel, 0, 100),
                    Note = reqItem.Note?.Trim(),
                    Toppings = itemToppings
                });
            }

            decimal discountAmount = 0;
            Voucher? voucher = null;
            if (!string.IsNullOrWhiteSpace(request.VoucherCode))
            {
                voucher = await orderRepository.GetVoucherByCodeAsync(request.VoucherCode.Trim().ToUpperInvariant(), ct)
                    ?? throw new AppException("Voucher not found.", 404);

                if (!voucher.IsActive || voucher.ExpiresAt <= DateTime.UtcNow || voucher.RemainingQuantity <= 0)
                    throw new AppException("Voucher is expired or out of uses.", 400);

                if (subTotal < voucher.MinOrderAmount)
                    throw new AppException($"Order must be at least {voucher.MinOrderAmount:N0} VND to use this voucher.", 400);

                discountAmount = Math.Min(subTotal * voucher.DiscountPercent / 100m, voucher.MaxDiscountAmount);
                voucher.RemainingQuantity -= 1;
            }

            var totalAmount = Math.Max(0, subTotal - discountAmount);
            var order = new Order
            {
                OrderCode = $"CF-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
                UserId = userId,
                TableId = table?.Id,
                VoucherId = voucher?.Id,
                OrderType = request.OrderType,
                Status = OrderStatus.Pending,
                SubTotal = subTotal,
                DiscountAmount = discountAmount,
                TotalAmount = totalAmount,
                Note = request.Note?.Trim(),
                DeliveryAddress = request.DeliveryAddress?.Trim(),
                CustomerName = request.CustomerName?.Trim(),
                CustomerPhone = request.CustomerPhone?.Trim(),
                Items = orderItems,
                Payment = new Payment
                {
                    Method = request.PaymentMethod,
                    Status = PaymentStatus.Unpaid,
                    Amount = totalAmount
                }
            };

            if (userId is not null)
            {
                var user = await userRepository.GetByIdAsync(userId.Value, ct);
                if (user is not null)
                {
                    // 1 loyalty point per 10,000 VND
                    user.LoyaltyPoints += (int)(totalAmount / 10000m);
                }
            }

            await orderRepository.AddOrderAsync(order, ct);
            await unitOfWork.SaveChangesAsync(ct);
            await unitOfWork.CommitTransactionAsync(ct);

            var savedOrder = await orderRepository.GetByIdWithDetailsAsync(order.Id, ct);
            var dto = MapOrder(savedOrder!);
            await orderNotifier.NotifyOrderCreatedAsync(dto, ct);
            return dto;
        }
        catch
        {
            await unitOfWork.RollbackTransactionAsync(ct);
            throw;
        }
    }

    public async Task<List<OrderDto>> GetOrdersAsync(
        OrderStatus? status,
        Guid? userId,
        int limit = 50,
        OrderType? orderType = null,
        DateOnly? date = null,
        string? search = null,
        CancellationToken ct = default)
    {
        var orders = await orderRepository.GetOrdersAsync(status, userId, limit, orderType, date, search, ct);
        return orders.Select(MapOrder).ToList();
    }

    public async Task<OrderDto> GetOrderByIdAsync(Guid id, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdWithDetailsAsync(id, ct)
            ?? throw new AppException("Order not found.", 404);

        return MapOrder(order);
    }

    private static readonly Dictionary<OrderStatus, OrderStatus[]> AllowedStatusTransitions = new()
    {
        [OrderStatus.Pending] = [OrderStatus.Confirmed, OrderStatus.Cancelled],
        [OrderStatus.Confirmed] = [OrderStatus.Brewing, OrderStatus.Cancelled],
        [OrderStatus.Brewing] = [OrderStatus.Ready, OrderStatus.Cancelled],
        [OrderStatus.Ready] = [OrderStatus.Completed, OrderStatus.Cancelled],
        [OrderStatus.Completed] = [],
        [OrderStatus.Cancelled] = []
    };

    public async Task<OrderDto> UpdateOrderStatusAsync(Guid id, OrderStatus newStatus, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdWithDetailsAsync(id, ct)
            ?? throw new AppException("Order not found.", 404);

        if (!AllowedStatusTransitions.TryGetValue(order.Status, out var allowedNext) || !allowedNext.Contains(newStatus))
            throw new AppException($"Cannot transition order status from {order.Status} to {newStatus}.", 400);

        order.Status = newStatus;
        order.UpdatedAt = DateTime.UtcNow;

        if (newStatus == OrderStatus.Completed && order.Payment is not null && order.Payment.Status == PaymentStatus.Unpaid)
        {
            order.Payment.Status = PaymentStatus.Paid;
            order.Payment.PaidAt = DateTime.UtcNow;
        }

        if ((newStatus == OrderStatus.Completed || newStatus == OrderStatus.Cancelled) && order.Table is not null)
        {
            order.Table.Status = TableStatus.Available;
        }

        await unitOfWork.SaveChangesAsync(ct);

        var dto = MapOrder(order);
        await orderNotifier.NotifyOrderStatusUpdatedAsync(dto, ct);
        return dto;
    }

    public async Task<OrderDto> ConfirmPaymentAsync(Guid id, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdWithDetailsAsync(id, ct)
            ?? throw new AppException("Order not found.", 404);

        if (order.Status == OrderStatus.Cancelled)
            throw new AppException("Cannot confirm payment for a cancelled order.", 400);

        if (order.Payment is null)
            throw new AppException("Payment record not found for this order.", 400);

        if (order.Payment.Status == PaymentStatus.Paid)
            throw new AppException("Order is already paid.", 400);

        order.Payment.Status = PaymentStatus.Paid;
        order.Payment.PaidAt = DateTime.UtcNow;
        order.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);

        var dto = MapOrder(order);
        await orderNotifier.NotifyOrderStatusUpdatedAsync(dto, ct);
        return dto;
    }

    public async Task<List<TableDto>> GetTablesAsync(CancellationToken ct = default)
    {
        var tables = await orderRepository.GetTablesAsync(ct);
        return tables.Select(MapTable).ToList();
    }

    public async Task<TableDto> CreateTableAsync(CreateTableRequest request, CancellationToken ct = default)
    {
        var tableCode = request.TableCode.Trim().ToUpperInvariant();
        var name = request.Name.Trim();

        if (string.IsNullOrWhiteSpace(tableCode) || string.IsNullOrWhiteSpace(name))
            throw new AppException("Table code and name are required.");

        if (request.Capacity <= 0)
            throw new AppException("Table capacity must be greater than zero.");

        var existing = await orderRepository.GetTableByCodeAsync(tableCode, ct);
        if (existing is not null)
            throw new AppException("Table code already exists.", 409);

        var table = new CafeTable
        {
            TableCode = tableCode,
            Name = name,
            Capacity = request.Capacity,
            Status = TableStatus.Available
        };

        await orderRepository.AddTableAsync(table, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return MapTable(table);
    }

    public async Task<TableDto> UpdateTableAsync(Guid id, UpdateTableRequest request, CancellationToken ct = default)
    {
        var table = await orderRepository.GetTableByIdAsync(id, ct)
            ?? throw new AppException("Table not found.", 404);

        var tableCode = request.TableCode.Trim().ToUpperInvariant();
        var name = request.Name.Trim();

        if (string.IsNullOrWhiteSpace(tableCode) || string.IsNullOrWhiteSpace(name))
            throw new AppException("Table code and name are required.");

        if (request.Capacity <= 0)
            throw new AppException("Table capacity must be greater than zero.");

        var existing = await orderRepository.GetTableByCodeAsync(tableCode, ct);
        if (existing is not null && existing.Id != id)
            throw new AppException("Table code already exists.", 409);

        table.TableCode = tableCode;
        table.Name = name;
        table.Capacity = request.Capacity;
        table.Status = request.Status;
        table.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return MapTable(table);
    }

    public async Task<TableDto> UpdateTableStatusAsync(Guid id, TableStatus status, CancellationToken ct = default)
    {
        var table = await orderRepository.GetTableByIdAsync(id, ct)
            ?? throw new AppException("Table not found.", 404);

        table.Status = status;
        table.UpdatedAt = DateTime.UtcNow;
        await unitOfWork.SaveChangesAsync(ct);

        return MapTable(table);
    }

    public async Task DeleteTableAsync(Guid id, CancellationToken ct = default)
    {
        var table = await orderRepository.GetTableByIdAsync(id, ct)
            ?? throw new AppException("Table not found.", 404);

        if (table.Status == TableStatus.Occupied)
            throw new AppException("Cannot delete an occupied table.", 400);

        orderRepository.RemoveTable(table);
        await unitOfWork.SaveChangesAsync(ct);
    }

    private static TableDto MapTable(CafeTable table) =>
        new(table.Id, table.TableCode, table.Name, table.Capacity, table.Status.ToString());

    public Task<DashboardSummaryDto> GetDashboardSummaryAsync(CancellationToken ct = default)
        => orderRepository.GetDashboardSummaryAsync(ct);

    public async Task<List<DailyRevenueDto>> GetRevenueChartAsync(int days = 7, CancellationToken ct = default)
    {
        if (days is < 1 or > 365)
            throw new AppException("Days must be between 1 and 365.", 400);

        var endDate = DateOnly.FromDateTime(DateTime.UtcNow);
        var startDate = endDate.AddDays(-(days - 1));

        var raw = await orderRepository.GetDailyRevenueAsync(startDate, endDate, ct);
        var map = raw.ToDictionary(x => x.Date);

        var series = new List<DailyRevenueDto>(days);
        for (var d = startDate; d <= endDate; d = d.AddDays(1))
        {
            series.Add(map.TryGetValue(d, out var entry)
                ? entry
                : new DailyRevenueDto(d, 0m, 0));
        }

        return series;
    }

    public Task<List<TopProductDto>> GetTopProductsAsync(int top = 5, CancellationToken ct = default)
    {
        if (top is < 1 or > 50)
            throw new AppException("Top must be between 1 and 50.", 400);

        return orderRepository.GetTopProductsAsync(top, ct);
    }

    private static OrderDto MapOrder(Order order) => new(
        order.Id,
        order.OrderCode,
        order.OrderType.ToString(),
        order.Status.ToString(),
        order.Table?.Name,
        order.CustomerName ?? order.User?.FullName,
        order.CustomerPhone ?? order.User?.PhoneNumber,
        order.DeliveryAddress,
        order.SubTotal,
        order.DiscountAmount,
        order.TotalAmount,
        order.Payment?.Method.ToString() ?? PaymentMethod.Cash.ToString(),
        order.Payment?.Status.ToString() ?? PaymentStatus.Unpaid.ToString(),
        order.Note,
        order.CreatedAt,
        order.Items.Select(i => new OrderItemDto(
            i.Id,
            i.ProductName,
            i.SizeName,
            i.UnitPrice,
            i.Quantity,
            i.IceLevel,
            i.SugarLevel,
            i.Note,
            i.Toppings.Select(t => new OrderItemToppingDto(t.ToppingName, t.ToppingPrice)).ToList()
        )).ToList()
    );
}
