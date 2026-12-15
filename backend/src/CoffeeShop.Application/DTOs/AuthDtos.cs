namespace CoffeeShop.Application.DTOs;

public record RegisterRequest(string FullName, string Email, string PhoneNumber, string Password);

public record LoginRequest(string Email, string Password);

public record RefreshTokenRequest(string RefreshToken);

public record AuthResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresAt,
    UserProfileDto User
);

public record UserProfileDto(
    Guid Id,
    string FullName,
    string Email,
    string PhoneNumber,
    string Role,
    int LoyaltyPoints
);
