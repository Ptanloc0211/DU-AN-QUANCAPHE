using CoffeeShop.Application.DTOs;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Enums;

namespace CoffeeShop.Application.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task<User?> GetByRefreshTokenAsync(string refreshToken, CancellationToken ct = default);
    Task AddAsync(User user, CancellationToken ct = default);
}

public interface IMenuRepository
{
    Task<List<Category>> GetActiveCategoriesAsync(CancellationToken ct = default);
    Task<List<Product>> GetProductsWithVariantsAsync(Guid? categoryId, bool includeUnavailable, CancellationToken ct = default);
    Task<Product?> GetProductByIdAsync(Guid id, CancellationToken ct = default);
    Task<List<ProductVariant>> GetVariantsByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default);
    Task<List<Topping>> GetToppingsAsync(bool includeUnavailable, CancellationToken ct = default);
    Task<List<Topping>> GetToppingsByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default);
    Task<bool> CategoryExistsAsync(Guid categoryId, CancellationToken ct = default);
    Task AddProductAsync(Product product, CancellationToken ct = default);
    void RemoveProduct(Product product);
}

public interface IOrderRepository
{
    Task<Order?> GetByIdWithDetailsAsync(Guid id, CancellationToken ct = default);
    Task<Order?> GetByOrderCodeWithDetailsAsync(string orderCode, CancellationToken ct = default);
    Task<bool> HasOtherActiveOrdersForTableAsync(Guid tableId, Guid excludeOrderId, CancellationToken ct = default);
    Task<List<Order>> GetOrdersAsync(OrderStatus? status, Guid? userId, int limit, CancellationToken ct = default);
    Task<Voucher?> GetVoucherByCodeAsync(string code, CancellationToken ct = default);
    Task<List<Voucher>> GetVouchersAsync(CancellationToken ct = default);
    Task<Voucher?> GetVoucherByIdAsync(Guid id, CancellationToken ct = default);
    Task AddVoucherAsync(Voucher voucher, CancellationToken ct = default);
    void RemoveVoucher(Voucher voucher);
    Task<CafeTable?> GetTableByIdAsync(Guid tableId, CancellationToken ct = default);
    Task<List<CafeTable>> GetTablesAsync(CancellationToken ct = default);
    Task AddOrderAsync(Order order, CancellationToken ct = default);
    Task<DashboardSummaryDto> GetDashboardSummaryAsync(CancellationToken ct = default);
}

public interface IUnitOfWork
{
    Task BeginTransactionAsync(CancellationToken ct = default);
    Task CommitTransactionAsync(CancellationToken ct = default);
    Task RollbackTransactionAsync(CancellationToken ct = default);
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
}

public interface IJwtTokenService
{
    (string AccessToken, DateTime ExpiresAt) GenerateAccessToken(User user);
    string GenerateRefreshToken();
}

public interface IOrderNotifier
{
    Task NotifyOrderCreatedAsync(OrderDto order, CancellationToken ct = default);
    Task NotifyOrderStatusUpdatedAsync(OrderDto order, CancellationToken ct = default);
}
