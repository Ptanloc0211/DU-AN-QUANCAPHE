using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Domain.Entities;

namespace CoffeeShop.Application.Services;

public class MenuService(
    IMenuRepository menuRepository,
    IUnitOfWork unitOfWork,
    IImageStorageService imageStorage)
{
    // ==================== CATEGORIES ====================

    public async Task<List<CategoryDto>> GetCategoriesAsync(bool includeInactive = false, CancellationToken ct = default)
    {
        var categories = await menuRepository.GetCategoriesAsync(includeInactive, ct);
        return categories.Select(MapCategory).ToList();
    }

    public async Task<CategoryDto> CreateCategoryAsync(CreateCategoryRequest request, CancellationToken ct = default)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            throw new AppException("Tên danh mục không được để trống.");

        if (await menuRepository.CategoryNameExistsAsync(name, null, ct))
            throw new AppException("Tên danh mục đã tồn tại.", 409);

        var category = new Category
        {
            Name = name,
            Description = request.Description?.Trim(),
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive
        };

        await menuRepository.AddCategoryAsync(category, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return MapCategory(category);
    }

    public async Task<CategoryDto> UpdateCategoryAsync(Guid id, UpdateCategoryRequest request, CancellationToken ct = default)
    {
        var category = await menuRepository.GetCategoryByIdAsync(id, ct)
            ?? throw new AppException("Không tìm thấy danh mục.", 404);

        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            throw new AppException("Tên danh mục không được để trống.");

        if (await menuRepository.CategoryNameExistsAsync(name, id, ct))
            throw new AppException("Tên danh mục đã tồn tại.", 409);

        category.Name = name;
        category.Description = request.Description?.Trim();
        category.DisplayOrder = request.DisplayOrder;
        category.IsActive = request.IsActive;
        category.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return MapCategory(category);
    }

    public async Task DeleteCategoryAsync(Guid id, CancellationToken ct = default)
    {
        var category = await menuRepository.GetCategoryByIdAsync(id, ct)
            ?? throw new AppException("Không tìm thấy danh mục.", 404);

        var productCount = await menuRepository.CountProductsInCategoryAsync(id, ct);
        if (productCount > 0)
            throw new AppException($"Không thể xóa danh mục đang có {productCount} sản phẩm. Vui lòng chuyển sản phẩm sang danh mục khác hoặc ẩn danh mục.", 409);

        menuRepository.RemoveCategory(category);
        await unitOfWork.SaveChangesAsync(ct);
    }

    // ==================== PRODUCTS ====================

    public async Task<PagedResult<ProductDto>> GetProductsAsync(ProductQueryParams query, CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var normalizedQuery = query with { Page = page, PageSize = pageSize };

        var (products, totalItems) = await menuRepository.GetProductsPagedAsync(normalizedQuery, ct);
        var totalPages = totalItems == 0 ? 0 : (int)Math.Ceiling(totalItems / (double)pageSize);

        return new PagedResult<ProductDto>(
            products.Select(MapProduct).ToList(),
            page,
            pageSize,
            totalItems,
            totalPages
        );
    }

    public async Task<ProductDto> GetProductByIdAsync(Guid id, CancellationToken ct = default)
    {
        var product = await menuRepository.GetProductByIdAsync(id, ct)
            ?? throw new AppException("Không tìm thấy sản phẩm.", 404);

        return MapProduct(product);
    }

    public async Task<ProductDto> CreateProductAsync(CreateProductRequest request, CancellationToken ct = default)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            throw new AppException("Tên sản phẩm không được để trống.");

        if (!await menuRepository.CategoryExistsAsync(request.CategoryId, ct))
            throw new AppException("Danh mục không tồn tại.", 404);

        if (request.Variants is null || request.Variants.Count == 0)
            throw new AppException("Sản phẩm phải có ít nhất một kích cỡ (size).");

        var variants = ValidateAndBuildNewVariants(request.Variants);

        var product = new Product
        {
            CategoryId = request.CategoryId,
            Name = name,
            Description = request.Description?.Trim(),
            ImageUrl = string.IsNullOrWhiteSpace(request.ImageUrl) ? null : request.ImageUrl.Trim(),
            IsAvailable = true,
            Variants = variants
        };

        await menuRepository.AddProductAsync(product, ct);
        await unitOfWork.SaveChangesAsync(ct);

        var created = await menuRepository.GetProductByIdAsync(product.Id, ct);
        return MapProduct(created!);
    }

    public async Task<ProductDto> UpdateProductAsync(Guid id, UpdateProductRequest request, CancellationToken ct = default)
    {
        var product = await menuRepository.GetProductByIdAsync(id, ct)
            ?? throw new AppException("Không tìm thấy sản phẩm.", 404);

        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            throw new AppException("Tên sản phẩm không được để trống.");

        if (!await menuRepository.CategoryExistsAsync(request.CategoryId, ct))
            throw new AppException("Danh mục không tồn tại.", 404);

        if (request.Variants is null || request.Variants.Count == 0)
            throw new AppException("Sản phẩm phải có ít nhất một kích cỡ (size).");

        ValidateUpdateVariants(request.Variants);

        var oldImageUrl = product.ImageUrl;
        var newImageUrl = string.IsNullOrWhiteSpace(request.ImageUrl) ? null : request.ImageUrl.Trim();

        product.CategoryId = request.CategoryId;
        product.Name = name;
        product.Description = request.Description?.Trim();
        product.ImageUrl = newImageUrl;
        product.IsAvailable = request.IsAvailable;
        product.UpdatedAt = DateTime.UtcNow;

        // Cập nhật ProductVariants tại chỗ để giữ nguyên Id cũ (tránh hỏng giỏ hàng / nút Đặt lại)
        var existingById = product.Variants.ToDictionary(v => v.Id);
        var incomingIds = request.Variants
            .Where(v => v.Id.HasValue)
            .Select(v => v.Id!.Value)
            .ToHashSet();

        var toRemove = product.Variants.Where(v => !incomingIds.Contains(v.Id)).ToList();
        if (toRemove.Count > 0)
        {
            menuRepository.RemoveProductVariants(toRemove);
        }

        var hasExplicitDefault = request.Variants.Any(v => v.IsDefault);
        var defaultAssigned = false;

        foreach (var reqVariant in request.Variants)
        {
            var isDefault = hasExplicitDefault
                ? (reqVariant.IsDefault && !defaultAssigned)
                : !defaultAssigned;

            if (isDefault)
                defaultAssigned = true;

            if (reqVariant.Id.HasValue && existingById.TryGetValue(reqVariant.Id.Value, out var existing))
            {
                existing.SizeName = reqVariant.SizeName.Trim();
                existing.Price = reqVariant.Price;
                existing.IsDefault = isDefault;
                existing.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                var newVariant = new ProductVariant
                {
                    ProductId = product.Id,
                    SizeName = reqVariant.SizeName.Trim(),
                    Price = reqVariant.Price,
                    IsDefault = isDefault
                };
                await menuRepository.AddProductVariantAsync(newVariant, ct);
            }
        }

        await unitOfWork.SaveChangesAsync(ct);

        if (!string.Equals(oldImageUrl, newImageUrl, StringComparison.OrdinalIgnoreCase))
        {
            imageStorage.DeleteProductImageIfLocal(oldImageUrl);
        }

        var updated = await menuRepository.GetProductByIdAsync(product.Id, ct);
        return MapProduct(updated!);
    }

    public async Task<ProductDto> UpdateProductAvailabilityAsync(Guid id, bool isAvailable, CancellationToken ct = default)
    {
        var product = await menuRepository.GetProductByIdAsync(id, ct)
            ?? throw new AppException("Không tìm thấy sản phẩm.", 404);

        product.IsAvailable = isAvailable;
        product.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return MapProduct(product);
    }

    public async Task DeleteProductAsync(Guid id, CancellationToken ct = default)
    {
        var product = await menuRepository.GetProductByIdAsync(id, ct)
            ?? throw new AppException("Không tìm thấy sản phẩm.", 404);

        var oldImageUrl = product.ImageUrl;
        menuRepository.RemoveProduct(product);
        await unitOfWork.SaveChangesAsync(ct);

        imageStorage.DeleteProductImageIfLocal(oldImageUrl);
    }

    // ==================== TOPPINGS ====================

    public async Task<List<ToppingDto>> GetToppingsAsync(bool includeUnavailable = false, CancellationToken ct = default)
    {
        var toppings = await menuRepository.GetToppingsAsync(includeUnavailable, ct);
        return toppings.Select(MapTopping).ToList();
    }

    public async Task<ToppingDto> CreateToppingAsync(CreateToppingRequest request, CancellationToken ct = default)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            throw new AppException("Tên topping không được để trống.");

        if (request.Price < 0)
            throw new AppException("Giá topping không được nhỏ hơn 0.");

        if (await menuRepository.ToppingNameExistsAsync(name, null, ct))
            throw new AppException("Tên topping đã tồn tại.", 409);

        var topping = new Topping
        {
            Name = name,
            Price = request.Price,
            IsAvailable = request.IsAvailable
        };

        await menuRepository.AddToppingAsync(topping, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return MapTopping(topping);
    }

    public async Task<ToppingDto> UpdateToppingAsync(Guid id, UpdateToppingRequest request, CancellationToken ct = default)
    {
        var topping = await menuRepository.GetToppingByIdAsync(id, ct)
            ?? throw new AppException("Không tìm thấy topping.", 404);

        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            throw new AppException("Tên topping không được để trống.");

        if (request.Price < 0)
            throw new AppException("Giá topping không được nhỏ hơn 0.");

        if (await menuRepository.ToppingNameExistsAsync(name, id, ct))
            throw new AppException("Tên topping đã tồn tại.", 409);

        topping.Name = name;
        topping.Price = request.Price;
        topping.IsAvailable = request.IsAvailable;
        topping.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return MapTopping(topping);
    }

    public async Task DeleteToppingAsync(Guid id, CancellationToken ct = default)
    {
        var topping = await menuRepository.GetToppingByIdAsync(id, ct)
            ?? throw new AppException("Không tìm thấy topping.", 404);

        menuRepository.RemoveTopping(topping);
        await unitOfWork.SaveChangesAsync(ct);
    }

    // ==================== HELPERS ====================

    private static List<ProductVariant> ValidateAndBuildNewVariants(List<CreateProductVariantRequest> requests)
    {
        var hasExplicitDefault = requests.Any(v => v.IsDefault);
        var defaultAssigned = false;
        var seenSizes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var result = new List<ProductVariant>();

        foreach (var v in requests)
        {
            var sizeName = v.SizeName?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(sizeName))
                throw new AppException("Tên size không được để trống.");
            if (v.Price <= 0)
                throw new AppException($"Giá của size '{sizeName}' phải lớn hơn 0.");
            if (!seenSizes.Add(sizeName))
                throw new AppException($"Tên size '{sizeName}' bị trùng lặp.");

            var isDefault = hasExplicitDefault ? (v.IsDefault && !defaultAssigned) : !defaultAssigned;
            if (isDefault) defaultAssigned = true;

            result.Add(new ProductVariant
            {
                SizeName = sizeName,
                Price = v.Price,
                IsDefault = isDefault
            });
        }

        return result;
    }

    private static void ValidateUpdateVariants(List<UpdateProductVariantRequest> requests)
    {
        var seenSizes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var v in requests)
        {
            var sizeName = v.SizeName?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(sizeName))
                throw new AppException("Tên size không được để trống.");
            if (v.Price <= 0)
                throw new AppException($"Giá của size '{sizeName}' phải lớn hơn 0.");
            if (!seenSizes.Add(sizeName))
                throw new AppException($"Tên size '{sizeName}' bị trùng lặp.");
        }
    }

    private static CategoryDto MapCategory(Category c) => new(
        c.Id,
        c.Name,
        c.Description,
        c.DisplayOrder,
        c.IsActive,
        c.Products?.Count ?? 0
    );

    private static ToppingDto MapTopping(Topping t) => new(t.Id, t.Name, t.Price, t.IsAvailable);

    private static ProductDto MapProduct(Product product) => new(
        product.Id,
        product.CategoryId,
        product.Category?.Name ?? string.Empty,
        product.Name,
        product.Description,
        product.ImageUrl,
        product.IsAvailable,
        product.Variants
            .OrderBy(v => v.Price)
            .Select(v => new ProductVariantDto(v.Id, v.SizeName, v.Price, v.IsDefault))
            .ToList()
    );
}
