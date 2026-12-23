using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;
using ReactApp1.Server.Services;

namespace ReactApp1.Server.Controllers;

public record FaqDto(string Question, string Answer, int SortOrder, bool IsActive);
public record ContactRequestDto(string Name, string Phone, string? Kind, string? Message);
public record ContactStatusDto(string Status, string? AdminNote);

/// برندها، سؤالات متداول و درخواست مشاوره/استعلام صفحهٔ اصلی.
[ApiController, Route("api")]
public class EngagementController(AppDbContext db, LedgerService ledger) : ControllerBase
{
    static readonly string[] Kinds = ["consult", "inquiry", "other"];
    static readonly string[] Statuses = ["New", "InProgress", "Done"];

    // ---------- عمومی ----------
    [HttpGet("brands"), AllowAnonymous]
    public async Task<IActionResult> Brands(CancellationToken ct) =>
        Ok(await db.Brands.AsNoTracking().Where(b => db.Products.Any(p => p.IsPublished && p.BrandId == b.Id))
            .OrderBy(b => b.Name).Select(b => new { b.Id, b.Name, b.Slug, b.LogoUrl }).ToListAsync(ct));

    [HttpGet("faqs"), AllowAnonymous]
    public async Task<IActionResult> Faqs(CancellationToken ct) =>
        Ok(await db.FaqItems.AsNoTracking().Where(f => f.IsActive).OrderBy(f => f.SortOrder).ThenBy(f => f.Id)
            .Select(f => new { f.Id, f.Question, f.Answer }).ToListAsync(ct));

    [HttpPost("contact-requests"), AllowAnonymous, EnableRateLimiting("auth")]
    public async Task<IActionResult> Submit(ContactRequestDto d, CancellationToken ct)
    {
        var kind = string.IsNullOrWhiteSpace(d.Kind) ? "consult" : d.Kind.Trim();
        if (!Kinds.Contains(kind)) throw new DomainException("نوع درخواست نامعتبر است.");
        var r = new ContactRequest
        {
            Name = Validation.Required(d.Name, "نام", 100),
            Phone = Validation.NormalizePhone(d.Phone),
            Kind = kind,
            Message = Validation.Optional(d.Message, "توضیحات", 1000)
        };
        db.ContactRequests.Add(r);
        await db.SaveChangesAsync(ct);
        return Ok(new { r.Id });
    }

    // ---------- مدیریت سؤالات ----------
    static void Apply(FaqItem f, FaqDto d)
    {
        f.Question = Validation.Required(d.Question, "سؤال", 300);
        f.Answer = Validation.Required(d.Answer, "پاسخ", 2000);
        f.SortOrder = d.SortOrder;
        f.IsActive = d.IsActive;
    }

    [HttpGet("admin/faqs"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> AdminFaqs(CancellationToken ct) =>
        Ok(await db.FaqItems.AsNoTracking().OrderBy(f => f.SortOrder).ThenBy(f => f.Id).ToListAsync(ct));

    [HttpPost("admin/faqs"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> CreateFaq(FaqDto d, CancellationToken ct)
    {
        var f = new FaqItem();
        Apply(f, d);
        db.FaqItems.Add(f);
        await db.SaveChangesAsync(ct);
        return Ok(new { f.Id });
    }

    [HttpPut("admin/faqs/{id:int}"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> UpdateFaq(int id, FaqDto d, CancellationToken ct)
    {
        var f = await db.FaqItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("مورد یافت نشد.", 404);
        Apply(f, d);
        await db.SaveChangesAsync(ct);
        return Ok(new { f.Id });
    }

    [HttpDelete("admin/faqs/{id:int}"), Authorize(Roles = AppRoles.Content)]
    public async Task<IActionResult> DeleteFaq(int id, CancellationToken ct)
    {
        var f = await db.FaqItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("مورد یافت نشد.", 404);
        db.FaqItems.Remove(f);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    // ---------- مدیریت درخواست‌ها ----------
    [HttpGet("admin/contact-requests"), Authorize(Roles = AppRoles.People)]
    public async Task<IActionResult> AdminRequests([FromQuery] string? status, CancellationToken ct)
    {
        var q = db.ContactRequests.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(status)) q = q.Where(r => r.Status == status);
        return Ok(await q.OrderByDescending(r => r.CreatedAt).Take(300).ToListAsync(ct));
    }

    [HttpPut("admin/contact-requests/{id:int}"), Authorize(Roles = AppRoles.People)]
    public async Task<IActionResult> UpdateRequest(int id, ContactStatusDto d, CancellationToken ct)
    {
        var r = await db.ContactRequests.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("درخواست یافت نشد.", 404);
        if (!Statuses.Contains(d.Status)) throw new DomainException("وضعیت نامعتبر است.");
        r.Status = d.Status;
        r.AdminNote = Validation.Optional(d.AdminNote, "یادداشت", 500);
        ledger.Audit(User.GetUserId(), "UpdateContactRequest", "ContactRequest", r.Id, d.Status);
        await db.SaveChangesAsync(ct);
        return Ok(new { r.Id });
    }
}
