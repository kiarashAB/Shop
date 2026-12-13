using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;

namespace ReactApp1.Server.Controllers;

public record CategoryAdminDto(string Name, string Slug, int? ParentId, string? ImageUrl, string? Description, string? SeoTitle, string? SeoDescription, int SortOrder, bool IsActive);
public record BrandAdminDto(string Name, string Slug, string? LogoUrl);

/// مدیریت دسته‌بندی‌ها و برندها. حذف وجود ندارد: دسته غیرفعال می‌شود و برند ویرایش می‌شود (سوابق سفارش حفظ می‌شود).
[ApiController, Route("api/admin"), Authorize(Roles = AppRoles.Catalog)]
public class CatalogAdminController(AppDbContext db) : ControllerBase
{
    [HttpGet("categories")]
    public async Task<IActionResult> Categories(CancellationToken ct) =>
        Ok(await db.Categories.AsNoTracking().OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .Select(c => new { c.Id, c.Name, c.Slug, c.ParentId, c.ImageUrl, c.Description, c.SeoTitle, c.SeoDescription, c.SortOrder, c.IsActive, ProductCount = c.Products.Count })
            .ToListAsync(ct));

    async Task ApplyCategory(Category c, CategoryAdminDto d, int? selfId, CancellationToken ct)
    {
        var name = Validation.Required(d.Name, "نام دسته", 100);
        var slug = Validation.Required(d.Slug, "اسلاگ", 100);
        if (d.ParentId is int pid)
        {
            if (pid == selfId) throw new DomainException("دسته نمی‌تواند والد خودش باشد.");
            if (!await db.Categories.AnyAsync(x => x.Id == pid, ct)) throw new DomainException("دستهٔ والد وجود ندارد.");
            // جلوگیری از حلقه: والد نباید از نوادگان همین دسته باشد.
            for (var cur = (int?)pid; cur is not null && selfId is not null;)
            {
                var parent = await db.Categories.AsNoTracking().Where(x => x.Id == cur).Select(x => x.ParentId).FirstOrDefaultAsync(ct);
                if (parent == selfId) throw new DomainException("این والد باعث ایجاد حلقه در دسته‌ها می‌شود.");
                cur = parent;
            }
        }
        if (await db.Categories.AnyAsync(x => x.Slug == slug && x.Id != (selfId ?? 0), ct)) throw new DomainException("این اسلاگ قبلاً استفاده شده است.", 409);
        c.Name = name; c.Slug = slug; c.ParentId = d.ParentId; c.ImageUrl = d.ImageUrl; c.Description = d.Description;
        c.SeoTitle = d.SeoTitle; c.SeoDescription = d.SeoDescription; c.SortOrder = d.SortOrder; c.IsActive = d.IsActive;
    }

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory(CategoryAdminDto d, CancellationToken ct)
    {
        var c = new Category();
        await ApplyCategory(c, d, null, ct);
        db.Categories.Add(c);
        await db.SaveChangesAsync(ct);
        return Ok(new { c.Id });
    }

    [HttpPut("categories/{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, CategoryAdminDto d, CancellationToken ct)
    {
        var c = await db.Categories.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("دسته یافت نشد.", 404);
        await ApplyCategory(c, d, id, ct);
        await db.SaveChangesAsync(ct);
        return Ok(new { c.Id });
    }

    [HttpGet("brands/all")]
    public async Task<IActionResult> Brands(CancellationToken ct) =>
        Ok(await db.Brands.AsNoTracking().OrderBy(b => b.Name).Select(b => new { b.Id, b.Name, b.Slug, b.LogoUrl, ProductCount = db.Products.Count(p => p.BrandId == b.Id) }).ToListAsync(ct));

    async Task ApplyBrand(Brand b, BrandAdminDto d, int? selfId, CancellationToken ct)
    {
        var name = Validation.Required(d.Name, "نام برند", 100);
        var slug = Validation.Required(d.Slug, "اسلاگ", 100);
        if (await db.Brands.AnyAsync(x => x.Slug == slug && x.Id != (selfId ?? 0), ct)) throw new DomainException("این اسلاگ قبلاً استفاده شده است.", 409);
        b.Name = name; b.Slug = slug; b.LogoUrl = d.LogoUrl;
    }

    [HttpPost("brands")]
    public async Task<IActionResult> CreateBrand(BrandAdminDto d, CancellationToken ct)
    {
        var b = new Brand();
        await ApplyBrand(b, d, null, ct);
        db.Brands.Add(b);
        await db.SaveChangesAsync(ct);
        return Ok(new { b.Id });
    }

    [HttpPut("brands/{id:int}")]
    public async Task<IActionResult> UpdateBrand(int id, BrandAdminDto d, CancellationToken ct)
    {
        var b = await db.Brands.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("برند یافت نشد.", 404);
        await ApplyBrand(b, d, id, ct);
        await db.SaveChangesAsync(ct);
        return Ok(new { b.Id });
    }
}
