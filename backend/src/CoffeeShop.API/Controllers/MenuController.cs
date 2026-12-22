using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CoffeeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MenuController(MenuService menuService, IImageStorageService imageStorage) : ControllerBase
{
    private const long MaxImageBytes = 5 * 1024 * 1024; // 5MB

    // ==================== CATEGORIES ====================

    [HttpGet("categories")]
    public async Task<ActionResult<ApiResponse<List<CategoryDto>>>> GetCategories(
        [FromQuery] bool includeInactive = false,
        CancellationToken ct = default)
        => Ok(ApiResponse<List<CategoryDto>>.Ok(await menuService.GetCategoriesAsync(includeInactive, ct)));

    [Authorize(Roles = "Admin")]
    [HttpPost("categories")]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> CreateCategory(CreateCategoryRequest request, CancellationToken ct)
    {
        var category = await menuService.CreateCategoryAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<CategoryDto>.Ok(category, "Đã tạo danh mục mới."));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("categories/{id:guid}")]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> UpdateCategory(Guid id, UpdateCategoryRequest request, CancellationToken ct)
    {
        var category = await menuService.UpdateCategoryAsync(id, request, ct);
        return Ok(ApiResponse<CategoryDto>.Ok(category, "Đã cập nhật danh mục."));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("categories/{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteCategory(Guid id, CancellationToken ct)
    {
        await menuService.DeleteCategoryAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(new { }, "Đã xóa danh mục."));
    }

    // ==================== PRODUCTS ====================

    [HttpGet("products")]
    public async Task<ActionResult<ApiResponse<PagedResult<ProductDto>>>> GetProducts(
        [FromQuery] Guid? categoryId,
        [FromQuery] string? search,
        [FromQuery] decimal? minPrice,
        [FromQuery] decimal? maxPrice,
        [FromQuery] string? sortBy,
        [FromQuery] bool includeUnavailable = false,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken ct = default)
    {
        var query = new ProductQueryParams(categoryId, search, minPrice, maxPrice, sortBy, includeUnavailable, page, pageSize);
        var result = await menuService.GetProductsAsync(query, ct);
        return Ok(ApiResponse<PagedResult<ProductDto>>.Ok(result));
    }

    [HttpGet("products/{id:guid}")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> GetProduct(Guid id, CancellationToken ct)
        => Ok(ApiResponse<ProductDto>.Ok(await menuService.GetProductByIdAsync(id, ct)));

    [Authorize(Roles = "Admin")]
    [HttpPost("products")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> CreateProduct(CreateProductRequest request, CancellationToken ct)
    {
        var product = await menuService.CreateProductAsync(request, ct);
        return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, ApiResponse<ProductDto>.Ok(product, "Đã thêm sản phẩm mới."));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("products/{id:guid}")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> UpdateProduct(Guid id, UpdateProductRequest request, CancellationToken ct)
    {
        var product = await menuService.UpdateProductAsync(id, request, ct);
        return Ok(ApiResponse<ProductDto>.Ok(product, "Đã cập nhật sản phẩm."));
    }

    [Authorize(Roles = "Admin,Staff")]
    [HttpPatch("products/{id:guid}/availability")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> UpdateProductAvailability(
        Guid id,
        UpdateProductAvailabilityRequest request,
        CancellationToken ct)
    {
        var product = await menuService.UpdateProductAvailabilityAsync(id, request.IsAvailable, ct);
        var msg = product.IsAvailable ? "Đã mở bán lại sản phẩm." : "Đã đánh dấu tạm hết hàng.";
        return Ok(ApiResponse<ProductDto>.Ok(product, msg));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("products/{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteProduct(Guid id, CancellationToken ct)
    {
        await menuService.DeleteProductAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(new { }, "Đã xóa sản phẩm."));
    }

    // ==================== TOPPINGS ====================

    [HttpGet("toppings")]
    public async Task<ActionResult<ApiResponse<List<ToppingDto>>>> GetToppings(
        [FromQuery] bool includeUnavailable = false,
        CancellationToken ct = default)
        => Ok(ApiResponse<List<ToppingDto>>.Ok(await menuService.GetToppingsAsync(includeUnavailable, ct)));

    [Authorize(Roles = "Admin")]
    [HttpPost("toppings")]
    public async Task<ActionResult<ApiResponse<ToppingDto>>> CreateTopping(CreateToppingRequest request, CancellationToken ct)
    {
        var topping = await menuService.CreateToppingAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<ToppingDto>.Ok(topping, "Đã thêm topping mới."));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("toppings/{id:guid}")]
    public async Task<ActionResult<ApiResponse<ToppingDto>>> UpdateTopping(Guid id, UpdateToppingRequest request, CancellationToken ct)
    {
        var topping = await menuService.UpdateToppingAsync(id, request, ct);
        return Ok(ApiResponse<ToppingDto>.Ok(topping, "Đã cập nhật topping."));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("toppings/{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteTopping(Guid id, CancellationToken ct)
    {
        await menuService.DeleteToppingAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(new { }, "Đã xóa topping."));
    }

    // ==================== IMAGE UPLOAD ====================

    [Authorize(Roles = "Admin")]
    [HttpPost("upload-image")]
    [RequestSizeLimit(MaxImageBytes)]
    public async Task<ActionResult<ApiResponse<UploadImageResponse>>> UploadImage(IFormFile? file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            throw new AppException("Vui lòng chọn tệp ảnh để tải lên.");

        if (file.Length > MaxImageBytes)
            throw new AppException("Dung lượng ảnh vượt quá giới hạn tối đa 5MB.");

        await using var stream = file.OpenReadStream();
        var imageUrl = await imageStorage.SaveProductImageAsync(stream, file.FileName, ct);

        return Ok(ApiResponse<UploadImageResponse>.Ok(new UploadImageResponse(imageUrl), "Đã tải ảnh lên thành công."));
    }
}
