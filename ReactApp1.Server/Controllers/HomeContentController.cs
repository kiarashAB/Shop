using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;

namespace ReactApp1.Server.Controllers;

public record BannerAdminDto(BannerPlacement Placement, string Title, string? Subtitle, string? DiscountLabel, string? ButtonText, string ImageUrl, string? LinkUrl, int SortOrder, bool IsActive);
public record HomeSectionDto(int Id, string Title, string? Accent, string? Description, bool IsActive, int Limit, List<int>? ProductIds);

/// مدیریت محتوای صفحهٔ اصلی: بنرها و بخش‌ها (ترتیب، فعال بودن، عنوان، محصولات پیشنهادی).
[ApiController, Route("api")]
public class HomeContentController(AppDbContext db) : ControllerBase
{
    static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    const int MaxFeatured = 24;

    static List<int> Ids(string json)
    {
        try { return JsonSerializer.Deserialize<List<int>>(json, Json) ?? []; }
        catch (JsonException) { return []; }
    }

    // ---------------- بخش‌های صفحهٔ اصلی ----------------
    [HttpGet("home-sections"), AllowAnonymous]
    public async Task<IActionResult> Sections(CancellationToken ct)
    {
        var rows = await db.HomeSections.AsNoTracking().Where(s => s.IsActive).OrderBy(s => s.SortOrder).ToListAsync(ct);
        return Ok(rows.Select(s => new { s.Key, s.Title, s.Accent, s.Description, s.Limit, ProductIds = Ids(s.ProductIdsJson) }));
    }

    [HttpGet("admin/home-sections"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> AdminSections(CancellationToken ct)
    {
        var rows = await db.HomeSections.AsNoTracking().OrderBy(s => s.SortOrder).ToListAsync(ct);
        return Ok(rows.Select(s => new { s.Id, s.Key, s.Title, s.Accent, s.Description, s.IsActive, s.SortOrder, s.Limit, ProductIds = Ids(s.ProductIdsJson) }));
    }

    /// کل فهرست به ترتیب جدید ارسال می‌شود؛ ترتیب آرایه همان SortOrder می‌شود.
    [HttpPut("admin/home-sections"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> SaveSections(List<HomeSectionDto> dto, CancellationToken ct)
    {
        var rows = await db.HomeSections.ToListAsync(ct);
        if (dto.Count != rows.Count || dto.Select(d => d.Id).Distinct().Count() != dto.Count || dto.Any(d => rows.All(r => r.Id != d.Id)))
            throw new DomainException("فهرست بخش‌ها نامعتبر است. صفحه را تازه کنید و دوباره تلاش کنید.");

        for (var i = 0; i < dto.Count; i++)
        {
            var d = dto[i];
            var r = rows.First(x => x.Id == d.Id);
            var ids = (d.ProductIds ?? []).Distinct().ToList();
            if (ids.Count > MaxFeatured) throw new DomainException($"حداکثر {MaxFeatured} محصول برای هر بخش مجاز است.");
            if (ids.Count > 0 && await db.Products.CountAsync(p => ids.Contains(p.Id), ct) != ids.Count)
                throw new DomainException("یکی از محصولات انتخاب‌شده وجود ندارد.");
            if (r.Key == "featured" && d.IsActive && ids.Count == 0)
                throw new DomainException("برای فعال‌کردن بخش پیشنهادی حداقل یک محصول انتخاب کنید.");

            r.Title = Validation.Required(d.Title, "عنوان بخش", 100);
            r.Accent = string.IsNullOrWhiteSpace(d.Accent) ? null : Validation.Required(d.Accent, "عنوان رنگی", 100);
            r.Description = string.IsNullOrWhiteSpace(d.Description) ? null : Validation.Required(d.Description, "توضیحات", 300);
            r.IsActive = d.IsActive;
            r.Limit = Math.Clamp(d.Limit, 1, MaxFeatured);
            r.ProductIdsJson = JsonSerializer.Serialize(r.Key == "featured" ? ids : [], Json);
            r.SortOrder = i;
        }
        await db.SaveChangesAsync(ct);
        return await AdminSections(ct);
    }

    /// محصولات بخش «پیشنهادی» به همان ترتیبی که مدیر چیده است.
    [HttpGet("products-by-ids"), AllowAnonymous]
    public async Task<IActionResult> ProductsByIds([FromQuery] string ids, CancellationToken ct)
    {
        var wanted = (ids ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(x => int.TryParse(x, out var n) ? n : 0).Where(n => n > 0).Distinct().Take(MaxFeatured).ToList();
        var rows = await db.Products.AsNoTracking().Where(p => p.IsPublished && wanted.Contains(p.Id))
            .Select(p => new
            {
                p.Id, p.Name, p.Slug, p.SalePrice, p.DiscountPercent, InStock = p.StockQuantity > 0,
                CategoryName = p.Category!.Name, BrandName = p.Brand != null ? p.Brand.Name : null,
                ImageUrl = p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault()
            }).ToListAsync(ct);
        var items = wanted.Select(id => rows.FirstOrDefault(r => r.Id == id)).Where(r => r is not null).Select(p => new
        {
            p!.Id, p.Name, p.Slug, p.ImageUrl, p.InStock, p.CategoryName, p.BrandName, p.DiscountPercent,
            Price = p.SalePrice,
            FinalPrice = Math.Round(p.SalePrice * (1 - p.DiscountPercent / 100m), 0, MidpointRounding.AwayFromZero)
        });
        return Ok(new { items });
    }

    // ---------------- بنرها ----------------
    static void ApplyBanner(Banner b, BannerAdminDto d)
    {
        if (!Enum.IsDefined(d.Placement)) throw new DomainException("محل نمایش بنر نامعتبر است.");
        b.Placement = d.Placement;
        b.Title = Validation.Required(d.Title, "عنوان بنر", 120);
        b.Subtitle = string.IsNullOrWhiteSpace(d.Subtitle) ? null : Validation.Required(d.Subtitle, "زیرعنوان", 200);
        b.DiscountLabel = string.IsNullOrWhiteSpace(d.DiscountLabel) ? null : Validation.Required(d.DiscountLabel, "برچسب تخفیف", 40);
        b.ButtonText = string.IsNullOrWhiteSpace(d.ButtonText) ? null : Validation.Required(d.ButtonText, "متن دکمه", 40);
        b.ImageUrl = UrlRules.Safe(d.ImageUrl, "تصویر بنر");
        var link = UrlRules.Safe(d.LinkUrl, "لینک بنر", required: false);
        b.LinkUrl = link.Length == 0 ? null : link;
        b.SortOrder = d.SortOrder;
        b.IsActive = d.IsActive;
    }

    [HttpGet("admin/banners"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> AdminBanners(CancellationToken ct) =>
        Ok(await db.Banners.AsNoTracking().OrderBy(b => b.Placement).ThenBy(b => b.SortOrder)
            .Select(b => new { b.Id, Placement = b.Placement.ToString(), b.Title, b.Subtitle, b.DiscountLabel, b.ButtonText, b.ImageUrl, b.LinkUrl, b.SortOrder, b.IsActive })
            .ToListAsync(ct));

    [HttpPost("admin/banners"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> CreateBanner(BannerAdminDto d, CancellationToken ct)
    {
        var b = new Banner();
        ApplyBanner(b, d);
        db.Banners.Add(b);
        await db.SaveChangesAsync(ct);
        return Ok(new { b.Id });
    }

    [HttpPut("admin/banners/{id:int}"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> UpdateBanner(int id, BannerAdminDto d, CancellationToken ct)
    {
        var b = await db.Banners.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("بنر یافت نشد.", 404);
        ApplyBanner(b, d);
        await db.SaveChangesAsync(ct);
        return Ok(new { b.Id });
    }

    [HttpDelete("admin/banners/{id:int}"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> DeleteBanner(int id, CancellationToken ct)
    {
        var b = await db.Banners.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("بنر یافت نشد.", 404);
        db.Banners.Remove(b);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
