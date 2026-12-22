using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Interfaces;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Enums;

namespace CoffeeShop.Application.Services;

// Cặp 1: Quản lý người dùng dành cho Admin.
public class UserService(
    IUserRepository userRepository,
    IUnitOfWork unitOfWork,
    IPasswordHasher passwordHasher)
{
    public async Task<List<UserProfileDto>> GetUsersAsync(string? role, string? search, CancellationToken ct = default)
    {
        UserRole? parsedRole = null;
        if (!string.IsNullOrWhiteSpace(role))
        {
            if (!Enum.TryParse<UserRole>(role, ignoreCase: true, out var r))
                throw new AppException("Role không hợp lệ (Customer, Staff, Admin).");
            parsedRole = r;
        }

        var users = await userRepository.GetUsersAsync(parsedRole, search, ct);
        return users.Select(Map).ToList();
    }

    public async Task<UserProfileDto> CreateStaffAsync(CreateStaffRequest request, CancellationToken ct = default)
    {
        var fullName = InputRules.RequireFullName(request.FullName);
        var email = InputRules.RequireEmail(request.Email);
        var phone = InputRules.RequirePhone(request.PhoneNumber);
        var password = InputRules.RequirePassword(request.Password);

        if (await userRepository.GetByEmailAsync(email, ct) is not null)
            throw new AppException("Email is already registered.", 409);

        var user = new User
        {
            FullName = fullName,
            Email = email,
            PhoneNumber = phone,
            PasswordHash = passwordHasher.Hash(password),
            Role = UserRole.Staff,
            IsActive = true
        };

        await userRepository.AddAsync(user, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return Map(user);
    }

    public async Task<UserProfileDto> ToggleActiveAsync(Guid id, Guid currentAdminId, CancellationToken ct = default)
    {
        var user = await userRepository.GetByIdAsync(id, ct)
            ?? throw new AppException("User not found.", 404);

        if (user.Id == currentAdminId)
            throw new AppException("Bạn không thể tự khóa tài khoản của chính mình.", 400);

        // Không cho khóa admin cuối cùng đang hoạt động.
        if (user.IsActive && user.Role == UserRole.Admin &&
            await userRepository.CountActiveAdminsAsync(ct) <= 1)
            throw new AppException("Không thể khóa tài khoản Admin cuối cùng.", 400);

        user.IsActive = !user.IsActive;
        if (!user.IsActive)
        {
            // Khóa tài khoản => thu hồi phiên đăng nhập (refresh token).
            user.RefreshToken = null;
            user.RefreshTokenExpiryTime = null;
        }
        user.UpdatedAt = DateTime.UtcNow;

        await unitOfWork.SaveChangesAsync(ct);
        return Map(user);
    }

    private static UserProfileDto Map(User user) => new(
        user.Id,
        user.FullName,
        user.Email,
        user.PhoneNumber,
        user.Role.ToString(),
        user.LoyaltyPoints,
        user.IsActive
    );
}
