using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CoffeeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MenuController(MenuService menuService) : ControllerBase
{
    [HttpGet("categories")]
    public async Task<ActionResult<ApiResponse<List<CategoryDto>>>> GetCategories(CancellationToken ct)
        => Ok(ApiResponse<List<CategoryDto>>.Ok(await menuService.GetCategoriesAsync(ct)));

    [HttpGet("products")]
    public async Task<ActionResult<ApiResponse<List<ProductDto>>>> GetProducts(
        [FromQuery] Guid? categoryId,
        [FromQuery] bool includeUnavailable = false,
        CancellationToken ct = default)
        => Ok(ApiResponse<List<ProductDto>>.Ok(await menuService.GetProductsAsync(categoryId, includeUnavailable, ct)));

    [HttpGet("products/{id:guid}")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> GetProduct(Guid id, CancellationToken ct)
        => Ok(ApiResponse<ProductDto>.Ok(await menuService.GetProductByIdAsync(id, ct)));

    [HttpGet("toppings")]
    public async Task<ActionResult<ApiResponse<List<ToppingDto>>>> GetToppings(
        [FromQuery] bool includeUnavailable = false,
        CancellationToken ct = default)
        => Ok(ApiResponse<List<ToppingDto>>.Ok(await menuService.GetToppingsAsync(includeUnavailable, ct)));

    [Authorize(Roles = "Admin")]
    [HttpPost("products")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> CreateProduct(CreateProductRequest request, CancellationToken ct)
    {
        var product = await menuService.CreateProductAsync(request, ct);
        return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, ApiResponse<ProductDto>.Ok(product, "Product created."));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("products/{id:guid}")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> UpdateProduct(Guid id, UpdateProductRequest request, CancellationToken ct)
    {
        var product = await menuService.UpdateProductAsync(id, request, ct);
        return Ok(ApiResponse<ProductDto>.Ok(product, "Product updated."));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("products/{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteProduct(Guid id, CancellationToken ct)
    {
        await menuService.DeleteProductAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(new { }, "Product deleted."));
    }
}
