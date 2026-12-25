using CoffeeShop.Domain.Enums;

namespace CoffeeShop.Application.DTOs;

public record CreateOrderItemRequest(
    Guid ProductVariantId,
    int Quantity,
    int IceLevel,
    int SugarLevel,
    string? Note,
    List<Guid>? ToppingIds
);

public record CreateOrderRequest(
    OrderType OrderType,
    Guid? TableId,
    string? VoucherCode,
    PaymentMethod PaymentMethod,
    string? Note,
    string? DeliveryAddress,
    string? CustomerName,
    string? CustomerPhone,
    List<CreateOrderItemRequest> Items
);

public record UpdateOrderStatusRequest(OrderStatus Status);

public record OrderItemToppingDto(string ToppingName, decimal ToppingPrice);

public record OrderItemDto(
    Guid Id,
    string ProductName,
    string SizeName,
    decimal UnitPrice,
    int Quantity,
    int IceLevel,
    int SugarLevel,
    string? Note,
    List<OrderItemToppingDto> Toppings
);

public record OrderDto(
    Guid Id,
    string OrderCode,
    string OrderType,
    string Status,
    string? TableName,
    string? CustomerName,
    string? CustomerPhone,
    string? DeliveryAddress,
    decimal SubTotal,
    decimal DiscountAmount,
    decimal TotalAmount,
    string PaymentMethod,
    string PaymentStatus,
    string? Note,
    DateTime CreatedAt,
    List<OrderItemDto> Items
);

public record TableDto(Guid Id, string TableCode, string Name, int Capacity, string Status);

public record CreateTableRequest(string TableCode, string Name, int Capacity);

public record UpdateTableRequest(string TableCode, string Name, int Capacity, TableStatus Status);

public record UpdateTableStatusRequest(TableStatus Status);

public record DashboardSummaryDto(
    int TodayOrdersCount,
    decimal TodayRevenue,
    int PendingOrdersCount,
    int ActiveProductsCount
);

public record DailyRevenueDto(
    DateOnly Date,
    decimal Revenue,
    int OrdersCount
);

public record TopProductDto(
    string ProductName,
    int TotalQuantity,
    decimal TotalRevenue
);
