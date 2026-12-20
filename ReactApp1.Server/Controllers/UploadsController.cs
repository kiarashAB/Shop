using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;

namespace ReactApp1.Server.Controllers;

/// آپلود تصویر محصول/دسته. فقط JPEG/PNG/WebP/GIF (با بررسی امضای فایل)، حداکثر ۳ مگابایت؛ نام فایل تصادفی است.
[ApiController, Route("api")]
public class UploadsController(IWebHostEnvironment env) : ControllerBase
{
    const long MaxBytes = 3 * 1024 * 1024;
    static readonly Dictionary<string, string> Types = new()
    {
        [".jpg"] = "image/jpeg", [".png"] = "image/png", [".webp"] = "image/webp", [".gif"] = "image/gif",
    };

    string Dir => Path.Combine(env.ContentRootPath, "App_Data", "uploads");

    static string? DetectExtension(byte[] b)
    {
        if (b.Length > 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return ".jpg";
        if (b.Length > 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47) return ".png";
        if (b.Length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return ".webp";
        if (b.Length > 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') return ".gif";
        return null;
    }

    [HttpPost("admin/uploads"), Authorize(Roles = AppRoles.Catalog + "," + AppRoles.Content)]
    [RequestSizeLimit(MaxBytes + 64 * 1024), RequestFormLimits(MultipartBodyLengthLimit = MaxBytes + 64 * 1024)]
    public async Task<IActionResult> Upload(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) throw new DomainException("فایلی انتخاب نشده است.");
        if (file.Length > MaxBytes) throw new DomainException("حجم تصویر باید حداکثر ۳ مگابایت باشد.");

        using var ms = new MemoryStream();
        await file.CopyToAsync(ms, ct);
        var bytes = ms.ToArray();
        var ext = DetectExtension(bytes) ?? throw new DomainException("فقط تصویر JPG، PNG، WebP یا GIF مجاز است.");

        Directory.CreateDirectory(Dir);
        var name = Guid.NewGuid().ToString("N") + ext;
        await System.IO.File.WriteAllBytesAsync(Path.Combine(Dir, name), bytes, ct);
        return Ok(new { url = "/api/uploads/" + name });
    }

    [HttpGet("uploads/{name}"), AllowAnonymous]
    public IActionResult Get(string name)
    {
        var ext = Path.GetExtension(name).ToLowerInvariant();
        // فقط نام ساده‌ی تولیدشده‌ی خودمان؛ هیچ مسیر یا نام دلخواهی پذیرفته نمی‌شود.
        if (!Types.TryGetValue(ext, out var type) || name.Length != 32 + ext.Length || !name[..32].All(Uri.IsHexDigit)) return NotFound();
        var path = Path.Combine(Dir, name);
        if (!System.IO.File.Exists(path)) return NotFound();
        Response.Headers.CacheControl = "public,max-age=31536000,immutable";
        return PhysicalFile(path, type);
    }
}
