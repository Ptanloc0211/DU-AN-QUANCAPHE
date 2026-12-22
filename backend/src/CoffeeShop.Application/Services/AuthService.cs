using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Enums;

namespace CoffeeShop.Application.Services;

public class AuthService(
    IUserRepository userRepository,
    IUnitOfWork unitOfWork,
    IPasswordHasher passwordHasher,
    IJwtTokenService jwtTokenService)
{
    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var fullName = InputRules.RequireFullName(request.FullName);
        var email = InputRules.RequireEmail(request.Email);
        var phone = InputRules.RequirePhone(request.PhoneNumber);
        var password = InputRules.RequirePassword(request.Password);

        var existing = await userRepository.GetByEmailAsync(email, ct);
        if (existing is not null)
            throw new AppException("Email is already registered.", 409);

        var user = new User
        {
            FullName = fullName,
            Email = email,
            PhoneNumber = phone,
            PasswordHash = passwordHasher.Hash(password),
            Role = UserRole.Customer
        };

        var refreshToken = jwtTokenService.GenerateRefreshToken();
        user.RefreshToken = refreshToken;
        user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);

        await userRepository.AddAsync(user, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return BuildAuthResponse(user, refreshToken);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await userRepository.GetByEmailAsync(email, ct);
        if (user is null || !passwordHasher.Verify(request.Password, user.PasswordHash))
            throw new AppException("Invalid email or password.", 401);

        if (!user.IsActive)
            throw new AppException("Account is disabled.", 403);

        var refreshToken = jwtTokenService.GenerateRefreshToken();
        user.RefreshToken = refreshToken;
        user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
        user.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return BuildAuthResponse(user, refreshToken);
    }

    public async Task<AuthResponse> RefreshTokenAsync(RefreshTokenRequest request, CancellationToken ct = default)
    {
        var user = await userRepository.GetByRefreshTokenAsync(request.RefreshToken, ct);
        if (user is null || user.RefreshTokenExpiryTime is null || user.RefreshTokenExpiryTime <= DateTime.UtcNow)
            throw new AppException("Invalid or expired refresh token.", 401);

        var newRefreshToken = jwtTokenService.GenerateRefreshToken();
        user.RefreshToken = newRefreshToken;
        user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
        user.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return BuildAuthResponse(user, newRefreshToken);
    }

    public async Task<UserProfileDto> GetProfileAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await userRepository.GetByIdAsync(userId, ct)
            ?? throw new AppException("User not found.", 404);

        return MapUser(user);
    }

    // PUT /api/auth/profile
    public async Task<UserProfileDto> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default)
    {
        var user = await userRepository.GetByIdAsync(userId, ct)
            ?? throw new AppException("User not found.", 404);

        user.FullName = InputRules.RequireFullName(request.FullName);
        user.PhoneNumber = InputRules.RequirePhone(request.PhoneNumber);
        user.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return MapUser(user);
    }

    // POST /api/auth/change-password
    public async Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken ct = default)
    {
        var user = await userRepository.GetByIdAsync(userId, ct)
            ?? throw new AppException("User not found.", 404);

        if (string.IsNullOrEmpty(request.CurrentPassword) ||
            !passwordHasher.Verify(request.CurrentPassword, user.PasswordHash))
            throw new AppException("Mật khẩu hiện tại không đúng.", 400);

        var newPassword = InputRules.RequirePassword(request.NewPassword, "Mật khẩu mới");
        if (newPassword == request.CurrentPassword)
            throw new AppException("Mật khẩu mới phải khác mật khẩu hiện tại.");

        user.PasswordHash = passwordHasher.Hash(newPassword);
        // Đổi mật khẩu => thu hồi refresh token cũ, buộc các thiết bị khác đăng nhập lại.
        user.RefreshToken = null;
        user.RefreshTokenExpiryTime = null;
        user.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
    }

    // POST /api/auth/logout
    public async Task LogoutAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await userRepository.GetByIdAsync(userId, ct);
        if (user is null) return;

        user.RefreshToken = null;
        user.RefreshTokenExpiryTime = null;
        user.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
    }

    private AuthResponse BuildAuthResponse(User user, string refreshToken)
    {
        var (accessToken, expiresAt) = jwtTokenService.GenerateAccessToken(user);
        return new AuthResponse(accessToken, refreshToken, expiresAt, MapUser(user));
    }

    private static UserProfileDto MapUser(User user) => new(
        user.Id,
        user.FullName,
        user.Email,
        user.PhoneNumber,
        user.Role.ToString(),
        user.LoyaltyPoints,
        user.IsActive
    );
}
