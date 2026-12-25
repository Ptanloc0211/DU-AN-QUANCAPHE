using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace CoffeeShop.API.Hubs;

public class OrderHub : Hub
{
    [Authorize(Roles = "Staff,Admin")]
    public async Task JoinStaffRoom()
        => await Groups.AddToGroupAsync(Context.ConnectionId, "staff-pos");

    public async Task JoinOrderRoom(string orderCode)
        => await Groups.AddToGroupAsync(Context.ConnectionId, $"order-{orderCode}");
}

public class SignalROrderNotifier(IHubContext<OrderHub> hubContext) : IOrderNotifier
{
    public async Task NotifyOrderCreatedAsync(OrderDto order, CancellationToken ct = default)
    {
        await hubContext.Clients.Group("staff-pos").SendAsync("OrderCreated", order, ct);
    }

    public async Task NotifyOrderStatusUpdatedAsync(OrderDto order, CancellationToken ct = default)
    {
        await hubContext.Clients.Group("staff-pos").SendAsync("OrderStatusUpdated", order, ct);
        await hubContext.Clients.Group($"order-{order.OrderCode}").SendAsync("OrderStatusUpdated", order, ct);
    }
}
