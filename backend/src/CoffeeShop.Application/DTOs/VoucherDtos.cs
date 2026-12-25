namespace CoffeeShop.Application.DTOs;

public record VoucherPreviewRequest(string? VoucherCode, decimal SubTotal);

public record VoucherPreviewResponse(
    bool IsValid,
    decimal DiscountAmount,
    decimal FinalAmount,
    string Message
);

public record VoucherDto(
    Guid Id,
    string Code,
    int DiscountPercent,
    decimal MaxDiscountAmount,
    decimal MinOrderAmount,
    int RemainingQuantity,
    DateTime ExpiresAt,
    bool IsActive,
    DateTime CreatedAt,
    DateTime? UpdatedAt
);

public record CreateVoucherRequest(
    string Code,
    int DiscountPercent,
    decimal MaxDiscountAmount,
    decimal MinOrderAmount,
    int RemainingQuantity,
    DateTime ExpiresAt,
    bool IsActive = true
);

public record UpdateVoucherRequest(
    string Code,
    int DiscountPercent,
    decimal MaxDiscountAmount,
    decimal MinOrderAmount,
    int RemainingQuantity,
    DateTime ExpiresAt,
    bool IsActive
);
