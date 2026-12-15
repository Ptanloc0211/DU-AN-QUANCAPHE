namespace CoffeeShop.Domain.Enums;

public enum UserRole
{
    Customer = 0,
    Staff = 1,
    Admin = 2
}

public enum OrderStatus
{
    Pending = 0,
    Confirmed = 1,
    Brewing = 2,
    Ready = 3,
    Completed = 4,
    Cancelled = 5
}

public enum OrderType
{
    DineIn = 0,
    TakeAway = 1,
    Delivery = 2
}

public enum PaymentMethod
{
    Cash = 0,
    VietQR = 1,
    VNPay = 2,
    MoMo = 3
}

public enum PaymentStatus
{
    Unpaid = 0,
    Paid = 1,
    Refunded = 2
}

public enum TableStatus
{
    Available = 0,
    Occupied = 1,
    Reserved = 2
}
