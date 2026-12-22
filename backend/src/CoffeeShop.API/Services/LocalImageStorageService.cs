using CoffeeShop.Application.Common;
using CoffeeShop.Application.Interfaces;

namespace CoffeeShop.API.Services;

public class LocalImageStorageService(IWebHostEnvironment env) : IImageStorageService
{
    private const string RelativePrefix = "/images/products/";
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp"
    };

    public async Task<string> SaveProductImageAsync(Stream fileStream, string originalFileName, CancellationToken ct = default)
    {
        var ext = Path.GetExtension(originalFileName);
        if (string.IsNullOrWhiteSpace(ext) || !AllowedExtensions.Contains(ext))
            throw new AppException("Chỉ hỗ trợ định dạng ảnh .jpg, .jpeg, .png hoặc .webp.");

        var webRoot = env.WebRootPath;
        if (string.IsNullOrWhiteSpace(webRoot))
        {
            webRoot = Path.Combine(env.ContentRootPath, "wwwroot");
        }

        var folderPath = Path.Combine(webRoot, "images", "products");
        Directory.CreateDirectory(folderPath);

        var fileName = $"{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
        var fullPath = Path.Combine(folderPath, fileName);

        await using var output = new FileStream(fullPath, FileMode.Create, FileAccess.Write, FileShare.None);
        await fileStream.CopyToAsync(output, ct);

        return $"{RelativePrefix}{fileName}";
    }

    public void DeleteProductImageIfLocal(string? imageUrl)
    {
        if (string.IsNullOrWhiteSpace(imageUrl) ||
            !imageUrl.StartsWith(RelativePrefix, StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        var fileName = Path.GetFileName(imageUrl);
        if (string.IsNullOrWhiteSpace(fileName))
            return;

        var webRoot = env.WebRootPath;
        if (string.IsNullOrWhiteSpace(webRoot))
        {
            webRoot = Path.Combine(env.ContentRootPath, "wwwroot");
        }

        var fullPath = Path.Combine(webRoot, "images", "products", fileName);
        if (File.Exists(fullPath))
        {
            try
            {
                File.Delete(fullPath);
            }
            catch
            {
                // Ignore IO lock errors during cleanup
            }
        }
    }
}
