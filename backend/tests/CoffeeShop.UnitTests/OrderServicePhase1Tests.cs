using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Application.Services;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Enums;

namespace CoffeeShop.UnitTests;

public class OrderServicePhase1Tests
{
    private static OrderService CreateService(
        FakeOrderRepository orderRepo,
        FakeOrderNotifier? notifier = null)
    {
        return new OrderService(
            orderRepo,
            new FakeMenuRepository(),
            new FakeUserRepository(),
            new FakeUnitOfWork(),
            notifier ?? new FakeOrderNotifier());
    }

    [Fact]
    public async Task UpdateOrderStatus_ValidTransitionFlow_UpdatesAndNotifies()
    {
        var order = BuildSampleOrder(OrderStatus.Pending, withTable: true);
        var repo = new FakeOrderRepository([order]);
        var notifier = new FakeOrderNotifier();
        var service = CreateService(repo, notifier);

        var confirmed = await service.UpdateOrderStatusAsync(order.Id, OrderStatus.Confirmed);
        var brewing = await service.UpdateOrderStatusAsync(order.Id, OrderStatus.Brewing);
        var ready = await service.UpdateOrderStatusAsync(order.Id, OrderStatus.Ready);
        var completed = await service.UpdateOrderStatusAsync(order.Id, OrderStatus.Completed);

        Assert.Equal("Confirmed", confirmed.Status);
        Assert.Equal("Brewing", brewing.Status);
        Assert.Equal("Ready", ready.Status);
        Assert.Equal("Completed", completed.Status);
        Assert.Equal("Paid", completed.PaymentStatus);
        Assert.Equal(TableStatus.Available, order.Table!.Status);
        Assert.Equal(4, notifier.StatusUpdatedCalls);
    }

    [Theory]
    [InlineData(OrderStatus.Pending, OrderStatus.Completed)]
    [InlineData(OrderStatus.Brewing, OrderStatus.Confirmed)]
    [InlineData(OrderStatus.Completed, OrderStatus.Cancelled)]
    [InlineData(OrderStatus.Cancelled, OrderStatus.Completed)]
    public async Task UpdateOrderStatus_InvalidTransition_ThrowsAppException(OrderStatus initial, OrderStatus target)
    {
        var order = BuildSampleOrder(initial);
        var repo = new FakeOrderRepository([order]);
        var service = CreateService(repo);

        var ex = await Assert.ThrowsAsync<AppException>(() => service.UpdateOrderStatusAsync(order.Id, target));
        Assert.Equal(400, ex.StatusCode);
    }

    [Fact]
    public async Task ConfirmPayment_UnpaidActiveOrder_MarksPaidAndNotifies()
    {
        var order = BuildSampleOrder(OrderStatus.Brewing);
        var repo = new FakeOrderRepository([order]);
        var notifier = new FakeOrderNotifier();
        var service = CreateService(repo, notifier);

        var result = await service.ConfirmPaymentAsync(order.Id);

        Assert.Equal("Paid", result.PaymentStatus);
        Assert.NotNull(order.Payment!.PaidAt);
        Assert.Equal(1, notifier.StatusUpdatedCalls);
    }

    [Fact]
    public async Task ConfirmPayment_AlreadyPaidOrCancelled_ThrowsAppException()
    {
        var paidOrder = BuildSampleOrder(OrderStatus.Ready);
        paidOrder.Payment!.Status = PaymentStatus.Paid;

        var cancelledOrder = BuildSampleOrder(OrderStatus.Cancelled);

        var repo = new FakeOrderRepository([paidOrder, cancelledOrder]);
        var service = CreateService(repo);

        var paidEx = await Assert.ThrowsAsync<AppException>(() => service.ConfirmPaymentAsync(paidOrder.Id));
        var cancelEx = await Assert.ThrowsAsync<AppException>(() => service.ConfirmPaymentAsync(cancelledOrder.Id));

        Assert.Equal(400, paidEx.StatusCode);
        Assert.Equal(400, cancelEx.StatusCode);
    }

    [Fact]
    public async Task CreateTable_ValidRequest_NormalizesCodeAndCreatesTable()
    {
        var repo = new FakeOrderRepository([]);
        var service = CreateService(repo);

        var created = await service.CreateTableAsync(new CreateTableRequest(" b07 ", "Bàn 07", 4));

        Assert.Equal("B07", created.TableCode);
        Assert.Equal("Bàn 07", created.Name);
        Assert.Equal("Available", created.Status);
    }

    [Fact]
    public async Task CreateTable_DuplicateCode_ThrowsConflict409()
    {
        var existing = new CafeTable { TableCode = "B01", Name = "Bàn 01", Capacity = 4 };
        var repo = new FakeOrderRepository([], [existing]);
        var service = CreateService(repo);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            service.CreateTableAsync(new CreateTableRequest("b01", "Bàn Trùng", 4)));

        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task DeleteTable_OccupiedTable_Throws400_AndAvailableTableSucceeds()
    {
        var occupied = new CafeTable { TableCode = "B01", Name = "Bàn 01", Capacity = 4, Status = TableStatus.Occupied };
        var available = new CafeTable { TableCode = "B02", Name = "Bàn 02", Capacity = 4, Status = TableStatus.Available };
        var repo = new FakeOrderRepository([], [occupied, available]);
        var service = CreateService(repo);

        var ex = await Assert.ThrowsAsync<AppException>(() => service.DeleteTableAsync(occupied.Id));
        Assert.Equal(400, ex.StatusCode);

        await service.DeleteTableAsync(available.Id);
        var tables = await service.GetTablesAsync();
        Assert.Single(tables);
        Assert.Equal("B01", tables[0].TableCode);
    }

    [Fact]
    public async Task GetOrders_WithFilters_PassesFiltersAndMapsResults()
    {
        var targetDate = new DateOnly(2026, 12, 25);
        var match = BuildSampleOrder(OrderStatus.Pending);
        match.OrderCode = "CF-20261225-ABC123";
        match.OrderType = OrderType.TakeAway;
        match.CreatedAt = new DateTime(2026, 12, 25, 4, 0, 0, DateTimeKind.Utc);

        var other = BuildSampleOrder(OrderStatus.Completed);
        other.OrderCode = "CF-20261224-XYZ999";
        other.OrderType = OrderType.DineIn;
        other.CreatedAt = new DateTime(2026, 12, 24, 4, 0, 0, DateTimeKind.Utc);

        var repo = new FakeOrderRepository([match, other]);
        var service = CreateService(repo);

        var result = await service.GetOrdersAsync(OrderStatus.Pending, null, 20, OrderType.TakeAway, targetDate, "ABC123");

        Assert.Single(result);
        Assert.Equal("CF-20261225-ABC123", result[0].OrderCode);
    }

    private static Order BuildSampleOrder(OrderStatus status, bool withTable = false)
    {
        var table = withTable
            ? new CafeTable { TableCode = "B01", Name = "Bàn 01", Capacity = 4, Status = TableStatus.Occupied }
            : null;

        return new Order
        {
            OrderCode = "CF-TEST-001",
            OrderType = withTable ? OrderType.DineIn : OrderType.TakeAway,
            Status = status,
            TableId = table?.Id,
            Table = table,
            SubTotal = 35000,
            TotalAmount = 35000,
            Payment = new Payment { Method = PaymentMethod.Cash, Status = PaymentStatus.Unpaid, Amount = 35000 },
            Items =
            [
                new OrderItem
                {
                    ProductName = "Cà Phê Sữa Đá",
                    SizeName = "M",
                    UnitPrice = 35000,
                    Quantity = 1
                }
            ]
        };
    }

    private sealed class FakeOrderRepository(List<Order> orders, List<CafeTable>? tables = null) : IOrderRepository
    {
        private readonly List<CafeTable> _tables = tables ?? [];

        public Task<Order?> GetByIdWithDetailsAsync(Guid id, CancellationToken ct = default)
            => Task.FromResult(orders.FirstOrDefault(o => o.Id == id));

        public Task<List<Order>> GetOrdersAsync(
            OrderStatus? status,
            Guid? userId,
            int limit,
            OrderType? orderType = null,
            DateOnly? date = null,
            string? search = null,
            CancellationToken ct = default)
        {
            var query = orders.AsEnumerable();
            if (status is not null) query = query.Where(o => o.Status == status);
            if (userId is not null) query = query.Where(o => o.UserId == userId);
            if (orderType is not null) query = query.Where(o => o.OrderType == orderType);
            if (date is not null) query = query.Where(o => DateOnly.FromDateTime(o.CreatedAt) == date);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLowerInvariant();
                query = query.Where(o => o.OrderCode.ToLowerInvariant().Contains(term));
            }
            return Task.FromResult(query.Take(limit).ToList());
        }

        public Task<Voucher?> GetVoucherByCodeAsync(string code, CancellationToken ct = default) => Task.FromResult<Voucher?>(null);
        public Task<CafeTable?> GetTableByIdAsync(Guid tableId, CancellationToken ct = default)
            => Task.FromResult(_tables.FirstOrDefault(t => t.Id == tableId));
        public Task<CafeTable?> GetTableByCodeAsync(string tableCode, CancellationToken ct = default)
            => Task.FromResult(_tables.FirstOrDefault(t => t.TableCode == tableCode));
        public Task<List<CafeTable>> GetTablesAsync(CancellationToken ct = default)
            => Task.FromResult(_tables.OrderBy(t => t.TableCode).ToList());
        public Task AddTableAsync(CafeTable table, CancellationToken ct = default)
        {
            _tables.Add(table);
            return Task.CompletedTask;
        }
        public void RemoveTable(CafeTable table) => _tables.Remove(table);
        public Task AddOrderAsync(Order order, CancellationToken ct = default)
        {
            orders.Add(order);
            return Task.CompletedTask;
        }
        public Task<DashboardSummaryDto> GetDashboardSummaryAsync(CancellationToken ct = default)
            => Task.FromResult(new DashboardSummaryDto(0, 0, 0, 0));

        public Task<List<DailyRevenueDto>> GetDailyRevenueAsync(DateOnly startDate, DateOnly endDate, CancellationToken ct = default)
            => Task.FromResult(new List<DailyRevenueDto>());

        public Task<List<TopProductDto>> GetTopProductsAsync(int top, CancellationToken ct = default)
            => Task.FromResult(new List<TopProductDto>());
    }

    private sealed class FakeMenuRepository : IMenuRepository
    {
        public Task<List<Category>> GetActiveCategoriesAsync(CancellationToken ct = default) => Task.FromResult(new List<Category>());
        public Task<List<Product>> GetProductsWithVariantsAsync(Guid? categoryId, bool includeUnavailable, CancellationToken ct = default) => Task.FromResult(new List<Product>());
        public Task<Product?> GetProductByIdAsync(Guid id, CancellationToken ct = default) => Task.FromResult<Product?>(null);
        public Task<List<ProductVariant>> GetVariantsByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default) => Task.FromResult(new List<ProductVariant>());
        public Task<List<Topping>> GetToppingsAsync(bool includeUnavailable, CancellationToken ct = default) => Task.FromResult(new List<Topping>());
        public Task<List<Topping>> GetToppingsByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default) => Task.FromResult(new List<Topping>());
        public Task<bool> CategoryExistsAsync(Guid categoryId, CancellationToken ct = default) => Task.FromResult(false);
        public Task AddProductAsync(Product product, CancellationToken ct = default) => Task.CompletedTask;
        public void RemoveProduct(Product product) { }
    }

    private sealed class FakeUserRepository : IUserRepository
    {
        public Task<User?> GetByIdAsync(Guid id, CancellationToken ct = default) => Task.FromResult<User?>(null);
        public Task<User?> GetByEmailAsync(string email, CancellationToken ct = default) => Task.FromResult<User?>(null);
        public Task<User?> GetByRefreshTokenAsync(string refreshToken, CancellationToken ct = default) => Task.FromResult<User?>(null);
        public Task AddAsync(User user, CancellationToken ct = default) => Task.CompletedTask;
    }

    private sealed class FakeUnitOfWork : IUnitOfWork
    {
        public Task BeginTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public Task CommitTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public Task RollbackTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public Task<int> SaveChangesAsync(CancellationToken ct = default) => Task.FromResult(1);
    }

    private sealed class FakeOrderNotifier : IOrderNotifier
    {
        public int StatusUpdatedCalls { get; private set; }
        public Task NotifyOrderCreatedAsync(OrderDto order, CancellationToken ct = default) => Task.CompletedTask;
        public Task NotifyOrderStatusUpdatedAsync(OrderDto order, CancellationToken ct = default)
        {
            StatusUpdatedCalls++;
            return Task.CompletedTask;
        }
    }
}
