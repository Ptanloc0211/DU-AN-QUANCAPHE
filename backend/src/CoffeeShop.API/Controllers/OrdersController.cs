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
        var orders = await orderService.GetOrdersAsync(null, userId, 50, ct: ct);
        return Ok(ApiResponse<List<OrderDto>>.Ok(orders));
    }

    [Authorize(Roles = "Staff,Admin")]
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<OrderDto>>>> GetOrders(
        [FromQuery] OrderStatus? status,
        [FromQuery] OrderType? orderType,
        [FromQuery] DateOnly? date,
        [FromQuery] string? search,
        [FromQuery] int limit = 50,
        CancellationToken ct = default)
    {
        var orders = await orderService.GetOrdersAsync(status, null, limit, orderType, date, search, ct);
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

    [Authorize(Roles = "Staff,Admin")]
    [HttpPost("{id:guid}/confirm-payment")]
    public async Task<ActionResult<ApiResponse<OrderDto>>> ConfirmPayment(Guid id, CancellationToken ct)
    {
        var order = await orderService.ConfirmPaymentAsync(id, ct);
        return Ok(ApiResponse<OrderDto>.Ok(order, "Payment confirmed."));
    }
}

[ApiController]
[Route("api/[controller]")]
public class TablesController(OrderService orderService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<TableDto>>>> GetTables(CancellationToken ct)
        => Ok(ApiResponse<List<TableDto>>.Ok(await orderService.GetTablesAsync(ct)));

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<ApiResponse<TableDto>>> CreateTable(CreateTableRequest request, CancellationToken ct)
    {
        var table = await orderService.CreateTableAsync(request, ct);
        return Ok(ApiResponse<TableDto>.Ok(table, "Table created."));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<TableDto>>> UpdateTable(
        Guid id,
        UpdateTableRequest request,
        CancellationToken ct)
    {
        var table = await orderService.UpdateTableAsync(id, request, ct);
        return Ok(ApiResponse<TableDto>.Ok(table, "Table updated."));
    }

    [Authorize(Roles = "Staff,Admin")]
    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<ApiResponse<TableDto>>> UpdateTableStatus(
        Guid id,
        UpdateTableStatusRequest request,
        CancellationToken ct)
    {
        var table = await orderService.UpdateTableStatusAsync(id, request.Status, ct);
        return Ok(ApiResponse<TableDto>.Ok(table, "Table status updated."));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteTable(Guid id, CancellationToken ct)
    {
        await orderService.DeleteTableAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(new { }, "Table deleted."));
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class DashboardController(OrderService orderService) : ControllerBase
{
    [HttpGet("summary")]
    public async Task<ActionResult<ApiResponse<DashboardSummaryDto>>> GetSummary(CancellationToken ct)
        => Ok(ApiResponse<DashboardSummaryDto>.Ok(await orderService.GetDashboardSummaryAsync(ct)));

    [HttpGet("revenue")]
    public async Task<ActionResult<ApiResponse<List<DailyRevenueDto>>>> GetRevenue(
        [FromQuery] int days = 7,
        CancellationToken ct = default)
        => Ok(ApiResponse<List<DailyRevenueDto>>.Ok(await orderService.GetRevenueChartAsync(days, ct)));

    [HttpGet("top-products")]
    public async Task<ActionResult<ApiResponse<List<TopProductDto>>>> GetTopProducts(
        [FromQuery] int top = 5,
        CancellationToken ct = default)
        => Ok(ApiResponse<List<TopProductDto>>.Ok(await orderService.GetTopProductsAsync(top, ct)));
}
