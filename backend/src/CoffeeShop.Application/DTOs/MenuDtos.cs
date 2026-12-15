namespace CoffeeShop.Application.DTOs;

public record CategoryDto(Guid Id, string Name, string? Description, int DisplayOrder);

public record ProductVariantDto(Guid Id, string SizeName, decimal Price, bool IsDefault);

public record ProductDto(
    Guid Id,
    Guid CategoryId,
    string CategoryName,
    string Name,
    string? Description,
    string? ImageUrl,
    bool IsAvailable,
    List<ProductVariantDto> Variants
);

public record ToppingDto(Guid Id, string Name, decimal Price, bool IsAvailable);

public record CreateProductVariantRequest(string SizeName, decimal Price, bool IsDefault);

public record CreateProductRequest(
    Guid CategoryId,
    string Name,
    string? Description,
    string? ImageUrl,
    List<CreateProductVariantRequest> Variants
);

public record UpdateProductRequest(
    Guid CategoryId,
    string Name,
    string? Description,
    string? ImageUrl,
    bool IsAvailable,
    List<CreateProductVariantRequest> Variants
);
