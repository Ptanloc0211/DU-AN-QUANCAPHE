using System.Security.Claims;
using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CoffeeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class UsersController(UserService userService) : ControllerBase
{
    // GET /api/users?role=Staff&search=...
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<UserProfileDto>>>> GetUsers(
        [FromQuery] string? role, [FromQuery] string? search, CancellationToken ct)
    {
        var users = await userService.GetUsersAsync(role, search, ct);
        return Ok(ApiResponse<List<UserProfileDto>>.Ok(users));
    }

    // POST /api/users/staff
    [HttpPost("staff")]
    public async Task<ActionResult<ApiResponse<UserProfileDto>>> CreateStaff(CreateStaffRequest request, CancellationToken ct)
    {
        var user = await userService.CreateStaffAsync(request, ct);
        return Ok(ApiResponse<UserProfileDto>.Ok(user, "Đã tạo tài khoản nhân viên."));
    }

    // PATCH /api/users/{id}/toggle-active
    [HttpPatch("{id:guid}/toggle-active")]
    public async Task<ActionResult<ApiResponse<UserProfileDto>>> ToggleActive(Guid id, CancellationToken ct)
    {
        var currentId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var user = await userService.ToggleActiveAsync(id, currentId, ct);
        return Ok(ApiResponse<UserProfileDto>.Ok(user, user.IsActive ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản."));
    }
}
