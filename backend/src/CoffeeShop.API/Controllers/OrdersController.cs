using System.Security.Claims;
using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Services;
using CoffeeShop.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CoffeeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController(OrderService orderService) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<ApiResponse<OrderDto>>> CreateOrder(CreateOrderRequest request, CancellationToken ct)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        Guid? userId = Guid.TryParse(userIdClaim, out var parsed) ? parsed : null;

        var order = await orderService.CreateOrderAsync(request, userId, ct);
        return Ok(ApiResponse<OrderDto>.Ok(order, "Order created."));
    }

    [Authorize]
    [HttpGet("my")]
    public async Task<ActionResult<ApiResponse<List<OrderDto>>>> GetMyOrders(CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var orders = await orderService.GetOrdersAsync(null, userId, 50, ct);
        return Ok(ApiResponse<List<OrderDto>>.Ok(orders));
    }

    [Authorize(Roles = "Staff,Admin")]
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<OrderDto>>>> GetOrders(
        [FromQuery] OrderStatus? status,
        [FromQuery] int limit = 50,
        CancellationToken ct = default)
    {
        var orders = await orderService.GetOrdersAsync(status, null, limit, ct);
        return Ok(ApiResponse<List<OrderDto>>.Ok(orders));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<OrderDto>>> GetOrder(Guid id, CancellationToken ct)
        => Ok(ApiResponse<OrderDto>.Ok(await orderService.GetOrderByIdAsync(id, ct)));

    [Authorize(Roles = "Staff,Admin")]
    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<ApiResponse<OrderDto>>> UpdateStatus(
        Guid id,
        UpdateOrderStatusRequest request,
        CancellationToken ct)
    {
        var order = await orderService.UpdateOrderStatusAsync(id, request.Status, ct);
        return Ok(ApiResponse<OrderDto>.Ok(order, "Order status updated."));
    }
}

[ApiController]
[Route("api/[controller]")]
public class TablesController(OrderService orderService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<TableDto>>>> GetTables(CancellationToken ct)
        => Ok(ApiResponse<List<TableDto>>.Ok(await orderService.GetTablesAsync(ct)));
}

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class DashboardController(OrderService orderService) : ControllerBase
{
    [HttpGet("summary")]
    public async Task<ActionResult<ApiResponse<DashboardSummaryDto>>> GetSummary(CancellationToken ct)
        => Ok(ApiResponse<DashboardSummaryDto>.Ok(await orderService.GetDashboardSummaryAsync(ct)));
}
