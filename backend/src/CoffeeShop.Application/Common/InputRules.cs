using System.Text.RegularExpressions;

namespace CoffeeShop.Application.Common;

// Quy tắc kiểm tra dữ liệu đầu vào dùng chung cho Auth/Users (khớp với validate phía FE).
public static partial class InputRules
{
    public const int MinPasswordLength = 6;

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    private static partial Regex EmailRegex();

    [GeneratedRegex(@"^(\+84|0)\d{9,10}$")]
    private static partial Regex PhoneRegex();

    public static string RequireFullName(string? value)
    {
        var name = (value ?? string.Empty).Trim();
        if (name.Length < 2 || name.Length > 100)
            throw new AppException("Họ tên phải từ 2 đến 100 ký tự.");
        return name;
    }

    public static string RequireEmail(string? value)
    {
        var email = (value ?? string.Empty).Trim().ToLowerInvariant();
        if (!EmailRegex().IsMatch(email))
            throw new AppException("Email không hợp lệ.");
        return email;
    }

    public static string RequirePhone(string? value)
    {
        var phone = (value ?? string.Empty).Trim();
        if (!PhoneRegex().IsMatch(phone))
            throw new AppException("Số điện thoại không hợp lệ (VD: 0901234567).");
        return phone;
    }

    public static string RequirePassword(string? value, string label = "Mật khẩu")
    {
        var password = value ?? string.Empty;
        if (password.Length < MinPasswordLength || password.Length > 100)
            throw new AppException($"{label} phải từ {MinPasswordLength} đến 100 ký tự.");
        return password;
    }
}
