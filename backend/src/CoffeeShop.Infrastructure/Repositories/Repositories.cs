using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Enums;
using CoffeeShop.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace CoffeeShop.Infrastructure.Repositories;

public class UserRepository(AppDbContext db) : IUserRepository
{
    public Task<User?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);

    public Task<User?> GetByEmailAsync(string email, CancellationToken ct = default)
        => db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

    public Task<User?> GetByRefreshTokenAsync(string refreshToken, CancellationToken ct = default)
        => db.Users.FirstOrDefaultAsync(u => u.RefreshToken == refreshToken, ct);

    public Task AddAsync(User user, CancellationToken ct = default)
        => db.Users.AddAsync(user, ct).AsTask();
}

public class MenuRepository(AppDbContext db) : IMenuRepository
{
    public Task<List<Category>> GetActiveCategoriesAsync(CancellationToken ct = default)
        => db.Categories.Where(c => c.IsActive).OrderBy(c => c.DisplayOrder).ToListAsync(ct);

    public Task<List<Product>> GetProductsWithVariantsAsync(Guid? categoryId, bool includeUnavailable, CancellationToken ct = default)
    {
        var query = db.Products
            .Include(p => p.Category)
            .Include(p => p.Variants)
            .AsQueryable();

        if (!includeUnavailable)
            query = query.Where(p => p.IsAvailable);

        if (categoryId is not null)
            query = query.Where(p => p.CategoryId == categoryId);

        return query.OrderBy(p => p.Category.DisplayOrder).ThenBy(p => p.Name).ToListAsync(ct);
    }

    public Task<Product?> GetProductByIdAsync(Guid id, CancellationToken ct = default)
        => db.Products.Include(p => p.Category).Include(p => p.Variants).FirstOrDefaultAsync(p => p.Id == id, ct);

    public Task<List<ProductVariant>> GetVariantsByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default)
        => db.ProductVariants.Include(v => v.Product).Where(v => ids.Contains(v.Id)).ToListAsync(ct);

    public Task<List<Topping>> GetToppingsAsync(bool includeUnavailable, CancellationToken ct = default)
    {
        var query = db.Toppings.AsQueryable();
        if (!includeUnavailable)
            query = query.Where(t => t.IsAvailable);

        return query.OrderBy(t => t.Name).ToListAsync(ct);
    }

    public Task<List<Topping>> GetToppingsByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default)
        => db.Toppings.Where(t => ids.Contains(t.Id)).ToListAsync(ct);

    public Task<bool> CategoryExistsAsync(Guid categoryId, CancellationToken ct = default)
        => db.Categories.AnyAsync(c => c.Id == categoryId, ct);

    public Task AddProductAsync(Product product, CancellationToken ct = default)
        => db.Products.AddAsync(product, ct).AsTask();

    public void RemoveProduct(Product product) => db.Products.Remove(product);
}

public class OrderRepository(AppDbContext db) : IOrderRepository
{
    public Task<Order?> GetByIdWithDetailsAsync(Guid id, CancellationToken ct = default)
        => db.Orders
            .Include(o => o.User)
            .Include(o => o.Table)
            .Include(o => o.Voucher)
            .Include(o => o.Payment)
            .Include(o => o.Items)
                .ThenInclude(i => i.Toppings)
            .FirstOrDefaultAsync(o => o.Id == id, ct);

    public Task<Order?> GetByOrderCodeWithDetailsAsync(string orderCode, CancellationToken ct = default)
        => db.Orders
            .Include(o => o.User)
            .Include(o => o.Table)
            .Include(o => o.Voucher)
            .Include(o => o.Payment)
            .Include(o => o.Items)
                .ThenInclude(i => i.Toppings)
            .FirstOrDefaultAsync(o => o.OrderCode == orderCode, ct);

    public Task<bool> HasOtherActiveOrdersForTableAsync(Guid tableId, Guid excludeOrderId, CancellationToken ct = default)
        => db.Orders.AnyAsync(
            o => o.TableId == tableId
                 && o.Id != excludeOrderId
                 && o.Status != OrderStatus.Completed
                 && o.Status != OrderStatus.Cancelled,
            ct);

    public Task<List<Order>> GetOrdersAsync(OrderStatus? status, Guid? userId, int limit, CancellationToken ct = default)
    {
        var query = db.Orders
            .Include(o => o.User)
            .Include(o => o.Table)
            .Include(o => o.Payment)
            .Include(o => o.Items)
                .ThenInclude(i => i.Toppings)
            .AsQueryable();

        if (status is not null)
            query = query.Where(o => o.Status == status);

        if (userId is not null)
            query = query.Where(o => o.UserId == userId);

        return query.OrderByDescending(o => o.CreatedAt).Take(limit).ToListAsync(ct);
    }

    public Task<Voucher?> GetVoucherByCodeAsync(string code, CancellationToken ct = default)
        => db.Vouchers.FirstOrDefaultAsync(v => v.Code == code, ct);

    public Task<List<Voucher>> GetVouchersAsync(CancellationToken ct = default)
        => db.Vouchers.OrderByDescending(v => v.CreatedAt).ToListAsync(ct);

    public Task<Voucher?> GetVoucherByIdAsync(Guid id, CancellationToken ct = default)
        => db.Vouchers.FirstOrDefaultAsync(v => v.Id == id, ct);

    public Task AddVoucherAsync(Voucher voucher, CancellationToken ct = default)
        => db.Vouchers.AddAsync(voucher, ct).AsTask();

    public void RemoveVoucher(Voucher voucher) => db.Vouchers.Remove(voucher);

    public Task<CafeTable?> GetTableByIdAsync(Guid tableId, CancellationToken ct = default)
        => db.CafeTables.FirstOrDefaultAsync(t => t.Id == tableId, ct);

    public Task<List<CafeTable>> GetTablesAsync(CancellationToken ct = default)
        => db.CafeTables.OrderBy(t => t.TableCode).ToListAsync(ct);

    public Task AddOrderAsync(Order order, CancellationToken ct = default)
        => db.Orders.AddAsync(order, ct).AsTask();

    public async Task<DashboardSummaryDto> GetDashboardSummaryAsync(CancellationToken ct = default)
    {
        var todayUtc = DateTime.UtcNow.Date;
        var todayOrders = await db.Orders
            .Where(o => o.CreatedAt >= todayUtc && o.Status != OrderStatus.Cancelled)
            .ToListAsync(ct);

        var pendingCount = await db.Orders.CountAsync(
            o => o.Status == OrderStatus.Pending || o.Status == OrderStatus.Confirmed || o.Status == OrderStatus.Brewing,
            ct);
        var activeProducts = await db.Products.CountAsync(p => p.IsAvailable, ct);

        return new DashboardSummaryDto(
            todayOrders.Count,
            todayOrders.Sum(o => o.TotalAmount),
            pendingCount,
            activeProducts
        );
    }
}

public class UnitOfWork(AppDbContext db) : IUnitOfWork
{
    private IDbContextTransaction? _transaction;

    public async Task BeginTransactionAsync(CancellationToken ct = default)
    {
        _transaction ??= await db.Database.BeginTransactionAsync(ct);
    }

    public async Task CommitTransactionAsync(CancellationToken ct = default)
    {
        if (_transaction is not null)
        {
            await _transaction.CommitAsync(ct);
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public async Task RollbackTransactionAsync(CancellationToken ct = default)
    {
        if (_transaction is not null)
        {
            await _transaction.RollbackAsync(ct);
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public Task<int> SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
