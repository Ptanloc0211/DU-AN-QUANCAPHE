using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Domain.Entities;

namespace CoffeeShop.Application.Services;

public class MenuService(IMenuRepository menuRepository, IUnitOfWork unitOfWork)
{
    public async Task<List<CategoryDto>> GetCategoriesAsync(CancellationToken ct = default)
    {
        var categories = await menuRepository.GetActiveCategoriesAsync(ct);
        return categories
            .Select(c => new CategoryDto(c.Id, c.Name, c.Description, c.DisplayOrder))
            .ToList();
    }

    public async Task<List<ProductDto>> GetProductsAsync(Guid? categoryId, bool includeUnavailable = false, CancellationToken ct = default)
    {
        var products = await menuRepository.GetProductsWithVariantsAsync(categoryId, includeUnavailable, ct);
        return products.Select(MapProduct).ToList();
    }

    public async Task<ProductDto> GetProductByIdAsync(Guid id, CancellationToken ct = default)
    {
        var product = await menuRepository.GetProductByIdAsync(id, ct)
            ?? throw new AppException("Product not found.", 404);

        return MapProduct(product);
    }

    public async Task<List<ToppingDto>> GetToppingsAsync(bool includeUnavailable = false, CancellationToken ct = default)
    {
        var toppings = await menuRepository.GetToppingsAsync(includeUnavailable, ct);
        return toppings
            .Select(t => new ToppingDto(t.Id, t.Name, t.Price, t.IsAvailable))
            .ToList();
    }

    public async Task<ProductDto> CreateProductAsync(CreateProductRequest request, CancellationToken ct = default)
    {
        if (!await menuRepository.CategoryExistsAsync(request.CategoryId, ct))
            throw new AppException("Category does not exist.", 404);

        if (request.Variants is null || request.Variants.Count == 0)
            throw new AppException("Product must have at least one size variant.");

        var product = new Product
        {
            CategoryId = request.CategoryId,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim(),
            ImageUrl = request.ImageUrl?.Trim(),
            IsAvailable = true,
            Variants = request.Variants.Select(v => new ProductVariant
            {
                SizeName = v.SizeName.Trim(),
                Price = v.Price,
                IsDefault = v.IsDefault
            }).ToList()
        };

        await menuRepository.AddProductAsync(product, ct);
        await unitOfWork.SaveChangesAsync(ct);

        var created = await menuRepository.GetProductByIdAsync(product.Id, ct);
        return MapProduct(created!);
    }

    public async Task<ProductDto> UpdateProductAsync(Guid id, UpdateProductRequest request, CancellationToken ct = default)
    {
        var product = await menuRepository.GetProductByIdAsync(id, ct)
            ?? throw new AppException("Product not found.", 404);

        if (!await menuRepository.CategoryExistsAsync(request.CategoryId, ct))
            throw new AppException("Category does not exist.", 404);

        if (request.Variants is null || request.Variants.Count == 0)
            throw new AppException("Product must have at least one size variant.");

        product.CategoryId = request.CategoryId;
        product.Name = request.Name.Trim();
        product.Description = request.Description?.Trim();
        product.ImageUrl = request.ImageUrl?.Trim();
        product.IsAvailable = request.IsAvailable;
        product.UpdatedAt = DateTime.UtcNow;

        product.Variants.Clear();
        foreach (var variant in request.Variants)
        {
            product.Variants.Add(new ProductVariant
            {
                ProductId = product.Id,
                SizeName = variant.SizeName.Trim(),
                Price = variant.Price,
                IsDefault = variant.IsDefault
            });
        }

        await unitOfWork.SaveChangesAsync(ct);
        var updated = await menuRepository.GetProductByIdAsync(product.Id, ct);
        return MapProduct(updated!);
    }

    public async Task DeleteProductAsync(Guid id, CancellationToken ct = default)
    {
        var product = await menuRepository.GetProductByIdAsync(id, ct)
            ?? throw new AppException("Product not found.", 404);

        menuRepository.RemoveProduct(product);
        await unitOfWork.SaveChangesAsync(ct);
    }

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
