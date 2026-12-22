namespace CoffeeShop.Application.DTOs;

public record CategoryDto(
    Guid Id,
    string Name,
    string? Description,
    int DisplayOrder,
    bool IsActive = true,
    int ProductCount = 0
);

public record CreateCategoryRequest(
    string Name,
    string? Description,
    int DisplayOrder = 0,
    bool IsActive = true
);

public record UpdateCategoryRequest(
    string Name,
    string? Description,
    int DisplayOrder,
    bool IsActive
);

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

public record ProductQueryParams(
    Guid? CategoryId = null,
    string? Search = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    string? SortBy = null,
    bool IncludeUnavailable = false,
    int Page = 1,
    int PageSize = 12
);

public record ToppingDto(Guid Id, string Name, decimal Price, bool IsAvailable);

public record CreateToppingRequest(string Name, decimal Price, bool IsAvailable = true);

public record UpdateToppingRequest(string Name, decimal Price, bool IsAvailable);

public record CreateProductVariantRequest(string SizeName, decimal Price, bool IsDefault);

public record UpdateProductVariantRequest(Guid? Id, string SizeName, decimal Price, bool IsDefault);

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
    List<UpdateProductVariantRequest> Variants
);

public record UpdateProductAvailabilityRequest(bool IsAvailable);

public record UploadImageResponse(string ImageUrl);
