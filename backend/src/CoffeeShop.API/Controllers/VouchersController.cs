using CoffeeShop.Application.Common;
using CoffeeShop.Application.DTOs;
using CoffeeShop.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CoffeeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VouchersController(OrderService orderService) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("preview")]
    public async Task<ActionResult<ApiResponse<VoucherPreviewResponse>>> Preview(
        VoucherPreviewRequest request,
        CancellationToken ct)
    {
        var result = await orderService.PreviewVoucherAsync(request, ct);
        return Ok(ApiResponse<VoucherPreviewResponse>.Ok(result, result.Message));
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<VoucherDto>>>> GetAll(CancellationToken ct)
        => Ok(ApiResponse<List<VoucherDto>>.Ok(await orderService.GetVouchersAsync(ct)));

    [Authorize(Roles = "Admin")]
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<VoucherDto>>> GetById(Guid id, CancellationToken ct)
        => Ok(ApiResponse<VoucherDto>.Ok(await orderService.GetVoucherByIdAsync(id, ct)));

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<ApiResponse<VoucherDto>>> Create(
        CreateVoucherRequest request,
        CancellationToken ct)
    {
        var voucher = await orderService.CreateVoucherAsync(request, ct);
        return CreatedAtAction(nameof(GetById), new { id = voucher.Id }, ApiResponse<VoucherDto>.Ok(voucher, "Voucher created."));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<VoucherDto>>> Update(
        Guid id,
        UpdateVoucherRequest request,
        CancellationToken ct)
    {
        var voucher = await orderService.UpdateVoucherAsync(id, request, ct);
        return Ok(ApiResponse<VoucherDto>.Ok(voucher, "Voucher updated."));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id, CancellationToken ct)
    {
        await orderService.DeleteVoucherAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(new { }, "Voucher deleted."));
    }
}
