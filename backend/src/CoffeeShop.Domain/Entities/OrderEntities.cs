using CoffeeShop.Domain.Enums;

namespace CoffeeShop.Domain.Entities;

public class CafeTable : BaseEntity
{
    public string TableCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Capacity { get; set; } = 4;
    public TableStatus Status { get; set; } = TableStatus.Available;

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}

public class Voucher : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public int DiscountPercent { get; set; }
    public decimal MaxDiscountAmount { get; set; }
    public decimal MinOrderAmount { get; set; }
    public int RemainingQuantity { get; set; }
    public DateTime ExpiresAt { get; set; }
    public bool IsActive { get; set; } = true;
}

public class Order : BaseEntity
{
    public string OrderCode { get; set; } = string.Empty;
    public Guid? UserId { get; set; }
    public Guid? TableId { get; set; }
    public Guid? VoucherId { get; set; }
    public OrderType OrderType { get; set; } = OrderType.DineIn;
    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public string? Note { get; set; }
    public string? DeliveryAddress { get; set; }
    public string? CustomerName { get; set; }
    public string? CustomerPhone { get; set; }

    public User? User { get; set; }
    public CafeTable? Table { get; set; }
    public Voucher? Voucher { get; set; }
    public Payment? Payment { get; set; }
    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
}

public class OrderItem : BaseEntity
{
    public Guid OrderId { get; set; }
    public Guid ProductVariantId { get; set; }

    // Snapshot fields so historical orders stay immutable when menu prices change
    public string ProductName { get; set; } = string.Empty;
    public string SizeName { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }

    public int Quantity { get; set; }
    public int IceLevel { get; set; } = 100;
    public int SugarLevel { get; set; } = 100;
    public string? Note { get; set; }

    public Order Order { get; set; } = null!;
    public ICollection<OrderItemTopping> Toppings { get; set; } = new List<OrderItemTopping>();
}

public class OrderItemTopping : BaseEntity
{
    public Guid OrderItemId { get; set; }
    public Guid ToppingId { get; set; }
    public string ToppingName { get; set; } = string.Empty;
    public decimal ToppingPrice { get; set; }

    public OrderItem OrderItem { get; set; } = null!;
}

public class Payment : BaseEntity
{
    public Guid OrderId { get; set; }
    public PaymentMethod Method { get; set; } = PaymentMethod.Cash;
    public PaymentStatus Status { get; set; } = PaymentStatus.Unpaid;
    public decimal Amount { get; set; }
    public string? TransactionRef { get; set; }
    public DateTime? PaidAt { get; set; }

    public Order Order { get; set; } = null!;
}
