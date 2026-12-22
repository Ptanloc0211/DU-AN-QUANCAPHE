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
    public Task<List<Category>> GetCategoriesAsync(bool includeInactive = false, CancellationToken ct = default)
    {
        var query = db.Categories.Include(c => c.Products).AsQueryable();
        if (!includeInactive)
            query = query.Where(c => c.IsActive);

        return query.OrderBy(c => c.DisplayOrder).ThenBy(c => c.Name).ToListAsync(ct);
    }

    public Task<Category?> GetCategoryByIdAsync(Guid id, CancellationToken ct = default)
        => db.Categories.Include(c => c.Products).FirstOrDefaultAsync(c => c.Id == id, ct);

    public Task<bool> CategoryExistsAsync(Guid categoryId, CancellationToken ct = default)
        => db.Categories.AnyAsync(c => c.Id == categoryId, ct);

    public Task<bool> CategoryNameExistsAsync(string name, Guid? excludeId = null, CancellationToken ct = default)
    {
        var normalized = name.Trim().ToLower();
        return db.Categories.AnyAsync(
            c => c.Name.ToLower() == normalized && (!excludeId.HasValue || c.Id != excludeId.Value),
            ct);
    }

    public Task<int> CountProductsInCategoryAsync(Guid categoryId, CancellationToken ct = default)
        => db.Products.CountAsync(p => p.CategoryId == categoryId, ct);

    public Task AddCategoryAsync(Category category, CancellationToken ct = default)
        => db.Categories.AddAsync(category, ct).AsTask();

    public void RemoveCategory(Category category) => db.Categories.Remove(category);

    public async Task<(List<Product> Items, int TotalItems)> GetProductsPagedAsync(ProductQueryParams queryParams, CancellationToken ct = default)
    {
        var query = db.Products
            .Include(p => p.Category)
            .Include(p => p.Variants)
            .AsQueryable();

        if (!queryParams.IncludeUnavailable)
            query = query.Where(p => p.IsAvailable && p.Category.IsActive);

        if (queryParams.CategoryId is not null)
            query = query.Where(p => p.CategoryId == queryParams.CategoryId);

        if (!string.IsNullOrWhiteSpace(queryParams.Search))
        {
            var keyword = queryParams.Search.Trim().ToLower();
            query = query.Where(p =>
                p.Name.ToLower().Contains(keyword) ||
                (p.Description != null && p.Description.ToLower().Contains(keyword)));
        }

        if (queryParams.MinPrice.HasValue || queryParams.MaxPrice.HasValue)
        {
            var min = queryParams.MinPrice;
            var max = queryParams.MaxPrice;
            query = query.Where(p => p.Variants.Any(v =>
                (!min.HasValue || v.Price >= min.Value) &&
                (!max.HasValue || v.Price <= max.Value)));
        }

        var totalItems = await query.CountAsync(ct);

        query = queryParams.SortBy?.Trim().ToLowerInvariant() switch
        {
            "price_asc" => query
                .OrderBy(p => p.Variants.Any() ? p.Variants.Min(v => v.Price) : 0m)
                .ThenBy(p => p.Name),
            "price_desc" => query
                .OrderByDescending(p => p.Variants.Any() ? p.Variants.Min(v => v.Price) : 0m)
                .ThenBy(p => p.Name),
            "name_asc" => query.OrderBy(p => p.Name),
            "newest" => query.OrderByDescending(p => p.CreatedAt),
            _ => query.OrderBy(p => p.Category.DisplayOrder).ThenBy(p => p.Name)
        };

        var page = Math.Max(1, queryParams.Page);
        var pageSize = Math.Clamp(queryParams.PageSize, 1, 100);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return (items, totalItems);
    }

    public Task<Product?> GetProductByIdAsync(Guid id, CancellationToken ct = default)
        => db.Products.Include(p => p.Category).Include(p => p.Variants).FirstOrDefaultAsync(p => p.Id == id, ct);

    public Task<List<ProductVariant>> GetVariantsByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default)
        => db.ProductVariants.Include(v => v.Product).Where(v => ids.Contains(v.Id)).ToListAsync(ct);

    public Task AddProductAsync(Product product, CancellationToken ct = default)
        => db.Products.AddAsync(product, ct).AsTask();

    public void RemoveProduct(Product product) => db.Products.Remove(product);

    public Task AddProductVariantAsync(ProductVariant variant, CancellationToken ct = default)
        => db.ProductVariants.AddAsync(variant, ct).AsTask();

    public void RemoveProductVariants(IEnumerable<ProductVariant> variants)
        => db.ProductVariants.RemoveRange(variants);

    public Task<List<Topping>> GetToppingsAsync(bool includeUnavailable, CancellationToken ct = default)
    {
        var query = db.Toppings.AsQueryable();
        if (!includeUnavailable)
            query = query.Where(t => t.IsAvailable);

        return query.OrderBy(t => t.Name).ToListAsync(ct);
    }

    public Task<Topping?> GetToppingByIdAsync(Guid id, CancellationToken ct = default)
        => db.Toppings.FirstOrDefaultAsync(t => t.Id == id, ct);

    public Task<List<Topping>> GetToppingsByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default)
        => db.Toppings.Where(t => ids.Contains(t.Id)).ToListAsync(ct);

    public Task<bool> ToppingNameExistsAsync(string name, Guid? excludeId = null, CancellationToken ct = default)
    {
        var normalized = name.Trim().ToLower();
        return db.Toppings.AnyAsync(
            t => t.Name.ToLower() == normalized && (!excludeId.HasValue || t.Id != excludeId.Value),
            ct);
    }

    public Task AddToppingAsync(Topping topping, CancellationToken ct = default)
        => db.Toppings.AddAsync(topping, ct).AsTask();

    public void RemoveTopping(Topping topping) => db.Toppings.Remove(topping);
}

public class OrderRepository(AppDbContext db) : IOrderRepository
{
    public Task<Order?> GetByIdWithDetailsAsync(Guid id, CancellationToken ct = default)
        => db.Orders
            .Include(o => o.User)
            .Include(o => o.Table)
            .Include(o => o.Payment)
            .Include(o => o.Items)
                .ThenInclude(i => i.Toppings)
            .FirstOrDefaultAsync(o => o.Id == id, ct);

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
