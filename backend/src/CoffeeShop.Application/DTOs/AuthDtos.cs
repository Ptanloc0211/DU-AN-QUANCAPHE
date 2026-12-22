namespace CoffeeShop.Application.DTOs;

public record RegisterRequest(string FullName, string Email, string PhoneNumber, string Password);

public record LoginRequest(string Email, string Password);

public record RefreshTokenRequest(string RefreshToken);

// Cặp 1: cập nhật hồ sơ + đổi mật khẩu
public record UpdateProfileRequest(string FullName, string PhoneNumber);

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

// Cặp 1: Admin tạo tài khoản nhân viên
public record CreateStaffRequest(string FullName, string Email, string PhoneNumber, string Password);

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
    int LoyaltyPoints,
    bool IsActive = true
);
