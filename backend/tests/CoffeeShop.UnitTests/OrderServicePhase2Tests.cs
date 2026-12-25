using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Application.Services;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Enums;

namespace CoffeeShop.UnitTests;

public class OrderServicePhase2Tests
{
    private static OrderService CreateService(FakeAnalyticsOrderRepository repo)
        => new(repo, new StubMenuRepo(), new StubUserRepo(), new StubUow(), new StubNotifier());

    [Fact]
    public async Task GetRevenueChart_FillsMissingDaysWithZeroAndExcludesCancelled()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var twoDaysAgo = today.AddDays(-2);

        var orders = new List<Order>
        {
            new()
            {
                OrderCode = "CF-1",
                Status = OrderStatus.Completed,
                TotalAmount = 70000,
                CreatedAt = DateTime.SpecifyKind(today.ToDateTime(new TimeOnly(9, 0)), DateTimeKind.Utc)
            },
            new()
            {
                OrderCode = "CF-2",
                Status = OrderStatus.Pending,
                TotalAmount = 45000,
                CreatedAt = DateTime.SpecifyKind(today.ToDateTime(new TimeOnly(11, 0)), DateTimeKind.Utc)
            },
            new()
            {
                OrderCode = "CF-3",
                Status = OrderStatus.Cancelled,
                TotalAmount = 99000,
                CreatedAt = DateTime.SpecifyKind(today.ToDateTime(new TimeOnly(12, 0)), DateTimeKind.Utc)
            },
            new()
            {
                OrderCode = "CF-4",
                Status = OrderStatus.Ready,
                TotalAmount = 50000,
                CreatedAt = DateTime.SpecifyKind(twoDaysAgo.ToDateTime(new TimeOnly(15, 0)), DateTimeKind.Utc)
            }
        };

        var service = CreateService(new FakeAnalyticsOrderRepository(orders));
        var series = await service.GetRevenueChartAsync(3);

        Assert.Equal(3, series.Count);
        Assert.Equal(twoDaysAgo, series[0].Date);
        Assert.Equal(50000m, series[0].Revenue);
        Assert.Equal(1, series[0].OrdersCount);

        // Missing middle day filled with 0
        Assert.Equal(today.AddDays(-1), series[1].Date);
        Assert.Equal(0m, series[1].Revenue);
        Assert.Equal(0, series[1].OrdersCount);

        Assert.Equal(today, series[2].Date);
        Assert.Equal(115000m, series[2].Revenue);
        Assert.Equal(2, series[2].OrdersCount);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    [InlineData(366)]
    public async Task GetRevenueChart_InvalidDays_ThrowsAppException(int days)
    {
        var service = CreateService(new FakeAnalyticsOrderRepository([]));
        var ex = await Assert.ThrowsAsync<AppException>(() => service.GetRevenueChartAsync(days));
        Assert.Equal(400, ex.StatusCode);
    }

    [Fact]
    public async Task GetTopProducts_AggregatesQuantityAndRevenueIncludingToppings()
    {
        var orders = new List<Order>
        {
            new()
            {
                Status = OrderStatus.Completed,
                Items =
                [
                    new OrderItem
                    {
                        ProductName = "Cà Phê Sữa Đá",
                        UnitPrice = 35000,
                        Quantity = 2,
                        Toppings = [new OrderItemTopping { ToppingName = "Thạch", ToppingPrice = 8000 }]
                    },
                    new OrderItem
                    {
                        ProductName = "Trà Đào Cam Sả",
                        UnitPrice = 45000,
                        Quantity = 3
                    }
                ]
            },
            new()
            {
                Status = OrderStatus.Cancelled,
                Items =
                [
                    new OrderItem { ProductName = "Cà Phê Sữa Đá", UnitPrice = 35000, Quantity = 10 }
                ]
            }
        };

        var service = CreateService(new FakeAnalyticsOrderRepository(orders));
        var top = await service.GetTopProductsAsync(5);

        Assert.Equal(2, top.Count);
        Assert.Equal("Trà Đào Cam Sả", top[0].ProductName);
        Assert.Equal(3, top[0].TotalQuantity);
        Assert.Equal(135000m, top[0].TotalRevenue);

        Assert.Equal("Cà Phê Sữa Đá", top[1].ProductName);
        Assert.Equal(2, top[1].TotalQuantity);
        Assert.Equal(86000m, top[1].TotalRevenue);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(51)]
    public async Task GetTopProducts_InvalidTop_ThrowsAppException(int top)
    {
        var service = CreateService(new FakeAnalyticsOrderRepository([]));
        var ex = await Assert.ThrowsAsync<AppException>(() => service.GetTopProductsAsync(top));
        Assert.Equal(400, ex.StatusCode);
    }

    private sealed class FakeAnalyticsOrderRepository(List<Order> orders) : IOrderRepository
    {
        public Task<List<DailyRevenueDto>> GetDailyRevenueAsync(DateOnly startDate, DateOnly endDate, CancellationToken ct = default)
        {
            var startUtc = DateTime.SpecifyKind(startDate.ToDateTime(TimeOnly.MinValue), DateTimeKind.Utc);
            var endExclusiveUtc = DateTime.SpecifyKind(endDate.AddDays(1).ToDateTime(TimeOnly.MinValue), DateTimeKind.Utc);

            var data = orders
                .Where(o => o.CreatedAt >= startUtc && o.CreatedAt < endExclusiveUtc && o.Status != OrderStatus.Cancelled)
                .GroupBy(o => DateOnly.FromDateTime(o.CreatedAt))
                .Select(g => new DailyRevenueDto(g.Key, g.Sum(x => x.TotalAmount), g.Count()))
                .OrderBy(x => x.Date)
                .ToList();

            return Task.FromResult(data);
        }

        public Task<List<TopProductDto>> GetTopProductsAsync(int top, CancellationToken ct = default)
        {
            var data = orders
                .Where(o => o.Status != OrderStatus.Cancelled)
                .SelectMany(o => o.Items)
                .GroupBy(i => i.ProductName)
                .Select(g => new TopProductDto(
                    g.Key,
                    g.Sum(i => i.Quantity),
                    g.Sum(i => (i.UnitPrice + i.Toppings.Sum(t => t.ToppingPrice)) * i.Quantity)))
                .OrderByDescending(x => x.TotalQuantity)
                .ThenByDescending(x => x.TotalRevenue)
                .Take(top)
                .ToList();

            return Task.FromResult(data);
        }

        public Task<Order?> GetByIdWithDetailsAsync(Guid id, CancellationToken ct = default) => Task.FromResult<Order?>(null);
        public Task<List<Order>> GetOrdersAsync(OrderStatus? status, Guid? userId, int limit, OrderType? orderType = null, DateOnly? date = null, string? search = null, CancellationToken ct = default)
            => Task.FromResult(new List<Order>());
        public Task<Voucher?> GetVoucherByCodeAsync(string code, CancellationToken ct = default) => Task.FromResult<Voucher?>(null);
        public Task<CafeTable?> GetTableByIdAsync(Guid tableId, CancellationToken ct = default) => Task.FromResult<CafeTable?>(null);
        public Task<CafeTable?> GetTableByCodeAsync(string tableCode, CancellationToken ct = default) => Task.FromResult<CafeTable?>(null);
        public Task<List<CafeTable>> GetTablesAsync(CancellationToken ct = default) => Task.FromResult(new List<CafeTable>());
        public Task AddTableAsync(CafeTable table, CancellationToken ct = default) => Task.CompletedTask;
        public void RemoveTable(CafeTable table) { }
        public Task AddOrderAsync(Order order, CancellationToken ct = default) => Task.CompletedTask;
        public Task<DashboardSummaryDto> GetDashboardSummaryAsync(CancellationToken ct = default)
            => Task.FromResult(new DashboardSummaryDto(0, 0, 0, 0));
    }

    private sealed class StubMenuRepo : IMenuRepository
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

    private sealed class StubUserRepo : IUserRepository
    {
        public Task<User?> GetByIdAsync(Guid id, CancellationToken ct = default) => Task.FromResult<User?>(null);
        public Task<User?> GetByEmailAsync(string email, CancellationToken ct = default) => Task.FromResult<User?>(null);
        public Task<User?> GetByRefreshTokenAsync(string refreshToken, CancellationToken ct = default) => Task.FromResult<User?>(null);
        public Task AddAsync(User user, CancellationToken ct = default) => Task.CompletedTask;
    }

    private sealed class StubUow : IUnitOfWork
    {
        public Task BeginTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public Task CommitTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public Task RollbackTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public Task<int> SaveChangesAsync(CancellationToken ct = default) => Task.FromResult(1);
    }

    private sealed class StubNotifier : IOrderNotifier
    {
        public Task NotifyOrderCreatedAsync(OrderDto order, CancellationToken ct = default) => Task.CompletedTask;
        public Task NotifyOrderStatusUpdatedAsync(OrderDto order, CancellationToken ct = default) => Task.CompletedTask;
    }
}
