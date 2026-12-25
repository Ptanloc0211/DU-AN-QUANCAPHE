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
    IOrderNotifier orderNotifier,
    VietQrOptions vietQrOptions)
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

                var validation = ValidateAndCalculateVoucher(voucher, subTotal);
                if (!validation.IsValid)
                    throw new AppException(validation.Message, 400);

                discountAmount = validation.DiscountAmount;
                voucher.RemainingQuantity -= 1;
                voucher.UpdatedAt = DateTime.UtcNow;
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

    public async Task<List<OrderDto>> GetOrdersAsync(OrderStatus? status, Guid? userId, int limit = 50, CancellationToken ct = default)
    {
        var orders = await orderRepository.GetOrdersAsync(status, userId, limit, ct);
        return orders.Select(MapOrder).ToList();
    }

    public async Task<OrderDto> GetOrderByIdAsync(Guid id, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdWithDetailsAsync(id, ct)
            ?? throw new AppException("Order not found.", 404);

        return MapOrder(order);
    }

    public async Task<OrderDto> GetOrderByCodeAsync(string orderCode, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(orderCode))
            throw new AppException("Order code is required.", 400);

        var normalizedCode = orderCode.Trim().ToUpperInvariant();
        var order = await orderRepository.GetByOrderCodeWithDetailsAsync(normalizedCode, ct)
            ?? throw new AppException("Order not found.", 404);

        return MapOrder(order);
    }

    public async Task<OrderDto> ConfirmPaymentAsync(Guid id, ConfirmPaymentRequest? request = null, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdWithDetailsAsync(id, ct)
            ?? throw new AppException("Order not found.", 404);

        if (order.Status == OrderStatus.Cancelled)
            throw new AppException("Cannot confirm payment for a cancelled order.", 400);

        if (order.Payment is null)
            throw new AppException("Payment record not found for this order.", 400);

        if (order.Payment.Status == PaymentStatus.Paid)
            throw new AppException("Order payment has already been confirmed.", 400);

        order.Payment.Status = PaymentStatus.Paid;
        order.Payment.PaidAt = DateTime.UtcNow;
        order.Payment.UpdatedAt = DateTime.UtcNow;
        if (!string.IsNullOrWhiteSpace(request?.TransactionRef))
            order.Payment.TransactionRef = request.TransactionRef.Trim();

        order.UpdatedAt = DateTime.UtcNow;
        await unitOfWork.SaveChangesAsync(ct);

        var dto = MapOrder(order);
        await orderNotifier.NotifyOrderStatusUpdatedAsync(dto, ct);
        return dto;
    }

    public async Task<OrderDto> CancelOrderAsync(
        Guid id,
        Guid? userId,
        bool isStaffOrAdmin,
        string? orderCode,
        CancellationToken ct = default)
    {
        await unitOfWork.BeginTransactionAsync(ct);
        try
        {
            var order = await orderRepository.GetByIdWithDetailsAsync(id, ct)
                ?? throw new AppException("Order not found.", 404);

            if (!isStaffOrAdmin)
            {
                if (order.UserId is not null)
                {
                    if (userId is null || order.UserId != userId)
                        throw new AppException("You are not authorized to cancel this order.", 403);
                }
                else
                {
                    var suppliedCode = orderCode?.Trim();
                    if (string.IsNullOrWhiteSpace(suppliedCode) ||
                        !string.Equals(order.OrderCode, suppliedCode, StringComparison.OrdinalIgnoreCase))
                    {
                        throw new AppException("Valid orderCode is required to cancel this guest order.", 403);
                    }
                }
            }

            if (order.Status != OrderStatus.Pending)
                throw new AppException($"Only pending orders can be cancelled. Current status: {order.Status}.", 400);

            order.Status = OrderStatus.Cancelled;
            order.UpdatedAt = DateTime.UtcNow;

            if (order.Voucher is not null)
            {
                order.Voucher.RemainingQuantity += 1;
                order.Voucher.UpdatedAt = DateTime.UtcNow;
            }

            if (order.Table is not null)
            {
                var hasOtherActive = await orderRepository.HasOtherActiveOrdersForTableAsync(order.Table.Id, order.Id, ct);
                if (!hasOtherActive)
                {
                    order.Table.Status = TableStatus.Available;
                    order.Table.UpdatedAt = DateTime.UtcNow;
                }
            }

            if (order.Payment is not null && order.Payment.Status == PaymentStatus.Paid)
            {
                order.Payment.Status = PaymentStatus.Refunded;
                order.Payment.UpdatedAt = DateTime.UtcNow;
            }

            if (order.User is not null)
            {
                var earnedPoints = (int)(order.TotalAmount / 10000m);
                order.User.LoyaltyPoints = Math.Max(0, order.User.LoyaltyPoints - earnedPoints);
                order.User.UpdatedAt = DateTime.UtcNow;
            }

            await unitOfWork.SaveChangesAsync(ct);
            await unitOfWork.CommitTransactionAsync(ct);

            var dto = MapOrder(order);
            await orderNotifier.NotifyOrderStatusUpdatedAsync(dto, ct);
            return dto;
        }
        catch
        {
            await unitOfWork.RollbackTransactionAsync(ct);
            throw;
        }
    }

    public async Task<VoucherPreviewResponse> PreviewVoucherAsync(VoucherPreviewRequest request, CancellationToken ct = default)
    {
        if (request.SubTotal < 0)
            return new VoucherPreviewResponse(false, 0, 0, "Tổng tiền tạm tính không hợp lệ.");

        if (string.IsNullOrWhiteSpace(request.VoucherCode))
            return new VoucherPreviewResponse(false, 0, request.SubTotal, "Vui lòng nhập mã giảm giá.");

        var normalizedCode = request.VoucherCode.Trim().ToUpperInvariant();
        var voucher = await orderRepository.GetVoucherByCodeAsync(normalizedCode, ct);
        if (voucher is null)
            return new VoucherPreviewResponse(false, 0, request.SubTotal, "Mã giảm giá không tồn tại.");

        var (isValid, discountAmount, message) = ValidateAndCalculateVoucher(voucher, request.SubTotal);
        if (!isValid)
            return new VoucherPreviewResponse(false, 0, request.SubTotal, message);

        var finalAmount = Math.Max(0, request.SubTotal - discountAmount);
        return new VoucherPreviewResponse(true, discountAmount, finalAmount, message);
    }

    public async Task<List<VoucherDto>> GetVouchersAsync(CancellationToken ct = default)
    {
        var vouchers = await orderRepository.GetVouchersAsync(ct);
        return vouchers.Select(MapVoucher).ToList();
    }

    public async Task<VoucherDto> GetVoucherByIdAsync(Guid id, CancellationToken ct = default)
    {
        var voucher = await orderRepository.GetVoucherByIdAsync(id, ct)
            ?? throw new AppException("Voucher not found.", 404);

        return MapVoucher(voucher);
    }

    public async Task<VoucherDto> CreateVoucherAsync(CreateVoucherRequest request, CancellationToken ct = default)
    {
        var normalizedCode = ValidateVoucherInput(
            request.Code,
            request.DiscountPercent,
            request.MaxDiscountAmount,
            request.MinOrderAmount,
            request.RemainingQuantity,
            request.ExpiresAt);

        var existing = await orderRepository.GetVoucherByCodeAsync(normalizedCode, ct);
        if (existing is not null)
            throw new AppException($"Voucher code '{normalizedCode}' already exists.", 409);

        var voucher = new Voucher
        {
            Code = normalizedCode,
            DiscountPercent = request.DiscountPercent,
            MaxDiscountAmount = request.MaxDiscountAmount,
            MinOrderAmount = request.MinOrderAmount,
            RemainingQuantity = request.RemainingQuantity,
            ExpiresAt = NormalizeToUtc(request.ExpiresAt),
            IsActive = request.IsActive
        };

        await orderRepository.AddVoucherAsync(voucher, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return MapVoucher(voucher);
    }

    public async Task<VoucherDto> UpdateVoucherAsync(Guid id, UpdateVoucherRequest request, CancellationToken ct = default)
    {
        var voucher = await orderRepository.GetVoucherByIdAsync(id, ct)
            ?? throw new AppException("Voucher not found.", 404);

        var normalizedCode = ValidateVoucherInput(
            request.Code,
            request.DiscountPercent,
            request.MaxDiscountAmount,
            request.MinOrderAmount,
            request.RemainingQuantity,
            request.ExpiresAt);

        if (!string.Equals(voucher.Code, normalizedCode, StringComparison.Ordinal))
        {
            var duplicate = await orderRepository.GetVoucherByCodeAsync(normalizedCode, ct);
            if (duplicate is not null && duplicate.Id != id)
                throw new AppException($"Voucher code '{normalizedCode}' already exists.", 409);
        }

        voucher.Code = normalizedCode;
        voucher.DiscountPercent = request.DiscountPercent;
        voucher.MaxDiscountAmount = request.MaxDiscountAmount;
        voucher.MinOrderAmount = request.MinOrderAmount;
        voucher.RemainingQuantity = request.RemainingQuantity;
        voucher.ExpiresAt = NormalizeToUtc(request.ExpiresAt);
        voucher.IsActive = request.IsActive;
        voucher.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return MapVoucher(voucher);
    }

    public async Task DeleteVoucherAsync(Guid id, CancellationToken ct = default)
    {
        var voucher = await orderRepository.GetVoucherByIdAsync(id, ct)
            ?? throw new AppException("Voucher not found.", 404);

        orderRepository.RemoveVoucher(voucher);
        await unitOfWork.SaveChangesAsync(ct);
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
            var hasOtherActive = await orderRepository.HasOtherActiveOrdersForTableAsync(order.Table.Id, order.Id, ct);
            if (!hasOtherActive)
                order.Table.Status = TableStatus.Available;
        }

        await unitOfWork.SaveChangesAsync(ct);

        var dto = MapOrder(order);
        await orderNotifier.NotifyOrderStatusUpdatedAsync(dto, ct);
        return dto;
    }

    public async Task<List<TableDto>> GetTablesAsync(CancellationToken ct = default)
    {
        var tables = await orderRepository.GetTablesAsync(ct);
        return tables
            .Select(t => new TableDto(t.Id, t.TableCode, t.Name, t.Capacity, t.Status.ToString()))
            .ToList();
    }

    public Task<DashboardSummaryDto> GetDashboardSummaryAsync(CancellationToken ct = default)
        => orderRepository.GetDashboardSummaryAsync(ct);

    private static (bool IsValid, decimal DiscountAmount, string Message) ValidateAndCalculateVoucher(Voucher voucher, decimal subTotal)
    {
        if (!voucher.IsActive)
            return (false, 0, "Mã giảm giá hiện không khả dụng.");

        if (voucher.ExpiresAt <= DateTime.UtcNow)
            return (false, 0, "Mã giảm giá đã hết hạn.");

        if (voucher.RemainingQuantity <= 0)
            return (false, 0, "Mã giảm giá đã hết lượt sử dụng.");

        if (subTotal < voucher.MinOrderAmount)
            return (false, 0, $"Đơn hàng tối thiểu {voucher.MinOrderAmount:N0}đ để áp dụng mã này.");

        var discountAmount = Math.Min(subTotal * voucher.DiscountPercent / 100m, voucher.MaxDiscountAmount);
        return (true, discountAmount, $"Áp dụng mã {voucher.Code} thành công (giảm {voucher.DiscountPercent}%, tối đa {voucher.MaxDiscountAmount:N0}đ).");
    }

    private static string ValidateVoucherInput(
        string code,
        int discountPercent,
        decimal maxDiscountAmount,
        decimal minOrderAmount,
        int remainingQuantity,
        DateTime expiresAt)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new AppException("Voucher code is required.", 400);

        var normalizedCode = code.Trim().ToUpperInvariant();
        if (normalizedCode.Length > 40)
            throw new AppException("Voucher code must not exceed 40 characters.", 400);

        if (discountPercent is <= 0 or > 100)
            throw new AppException("Discount percent must be between 1 and 100.", 400);

        if (maxDiscountAmount < 0)
            throw new AppException("Max discount amount must be greater than or equal to zero.", 400);

        if (minOrderAmount < 0)
            throw new AppException("Min order amount must be greater than or equal to zero.", 400);

        if (remainingQuantity < 0)
            throw new AppException("Remaining quantity must be greater than or equal to zero.", 400);

        if (expiresAt == default)
            throw new AppException("Expiration date is required.", 400);

        return normalizedCode;
    }

    private static DateTime NormalizeToUtc(DateTime dateTime) => dateTime.Kind switch
    {
        DateTimeKind.Utc => dateTime,
        DateTimeKind.Local => dateTime.ToUniversalTime(),
        _ => DateTime.SpecifyKind(dateTime, DateTimeKind.Utc)
    };

    private static VoucherDto MapVoucher(Voucher voucher) => new(
        voucher.Id,
        voucher.Code,
        voucher.DiscountPercent,
        voucher.MaxDiscountAmount,
        voucher.MinOrderAmount,
        voucher.RemainingQuantity,
        voucher.ExpiresAt,
        voucher.IsActive,
        voucher.CreatedAt,
        voucher.UpdatedAt
    );

    private OrderDto MapOrder(Order order)
    {
        var qrCodeUrl = order.Payment?.Method == PaymentMethod.VietQR
            ? vietQrOptions.BuildQrCodeUrl(order.TotalAmount, order.OrderCode)
            : null;

        return new OrderDto(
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
            )).ToList(),
            qrCodeUrl,
            order.Payment?.PaidAt
        );
    }
}
