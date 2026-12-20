using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;
using ReactApp1.Server.Services;

namespace ReactApp1.Server.Controllers;

public record LinkItem(string Label, string Url);
public record BadgeItem(string Label, string? ImageUrl, string? Url);

public record SiteSettingsDto(
    string SiteName, string SiteTitle, string? SiteDescription, string? LogoUrl, string? LogoDarkUrl, string? FaviconUrl,
    string? Phone, string? Phone2, string? Email, string? Address, string? WorkingHours,
    string? FooterAbout, List<LinkItem>? FooterLinks, List<LinkItem>? SocialLinks, List<BadgeItem>? TrustBadges, string Copyright,
    bool ShowAbout, bool ShowQuickLinks, bool ShowCategories, bool ShowContact, bool ShowHours, bool ShowSocial, bool ShowTrustBadges,
    string PrimaryColor, string SecondaryColor, string AccentColor);

/// تنظیمات عمومی سایت: خواندن برای همه (هدر/فوتر/رنگ‌بندی)، ویرایش فقط برای مدیران.
[ApiController, Route("api")]
public partial class SiteSettingsController(AppDbContext db, LedgerService ledger) : ControllerBase
{
    static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    [GeneratedRegex("^#[0-9a-fA-F]{6}$")] private static partial Regex HexColor();

    static List<T> ParseList<T>(string json)
    {
        try { return JsonSerializer.Deserialize<List<T>>(json, Json) ?? []; }
        catch (JsonException) { return []; }
    }

    static SiteSettingsDto ToDto(SiteSettings s) => new(
        s.SiteName, s.SiteTitle, s.SiteDescription, s.LogoUrl, s.LogoDarkUrl, s.FaviconUrl, s.Phone, s.Phone2, s.Email, s.Address, s.WorkingHours,
        s.FooterAbout, ParseList<LinkItem>(s.FooterLinksJson), ParseList<LinkItem>(s.SocialLinksJson), ParseList<BadgeItem>(s.TrustBadgesJson), s.Copyright,
        s.ShowAbout, s.ShowQuickLinks, s.ShowCategories, s.ShowContact, s.ShowHours, s.ShowSocial, s.ShowTrustBadges,
        s.PrimaryColor, s.SecondaryColor, s.AccentColor);

    async Task<SiteSettings> LoadAsync(CancellationToken ct)
    {
        var s = await db.SiteSettings.FirstOrDefaultAsync(x => x.Id == 1, ct);
        if (s is null)
        {
            s = SiteSettings.CreateDefault();
            db.SiteSettings.Add(s);
            await db.SaveChangesAsync(ct);
        }
        return s;
    }

    [HttpGet("site-settings"), AllowAnonymous]
    public async Task<IActionResult> Get(CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-cache";
        return Ok(ToDto(await LoadAsync(ct)));
    }

    // ---------- اعتبارسنجی ----------
    static string? Opt(string? v, int max, string label)
    {
        var t = v?.Trim();
        if (string.IsNullOrEmpty(t)) return null;
        if (t.Length > max) throw new DomainException($"{label} نباید بیشتر از {max} کاراکتر باشد.");
        return t;
    }

    /// آدرس داخلی (/…) یا http(s). هرگونه طرح دیگر (javascript:، data: …) رد می‌شود.
    static string SafeUrl(string? v, string label, bool httpsOnly = false)
    {
        var t = (v ?? "").Trim();
        var okInternal = !httpsOnly && t.StartsWith('/') && !t.StartsWith("//");
        var okAbsolute = Uri.TryCreate(t, UriKind.Absolute, out var u)
            && (u.Scheme == Uri.UriSchemeHttps || (!httpsOnly && u.Scheme == Uri.UriSchemeHttp));
        if (t.Length == 0 || t.Length > 500 || !(okInternal || okAbsolute))
            throw new DomainException($"{label}: آدرس معتبر نیست (باید با / یا {(httpsOnly ? "https://" : "http(s)://")} شروع شود).");
        return t;
    }

    static string? OptUrl(string? v, string label) => string.IsNullOrWhiteSpace(v) ? null : SafeUrl(v, label);

    static string Color(string? v, string label)
    {
        var t = (v ?? "").Trim();
        if (!HexColor().IsMatch(t)) throw new DomainException($"{label} باید به شکل #RRGGBB باشد.");
        return t.ToUpperInvariant();
    }

    static List<LinkItem> Links(List<LinkItem>? items, string label, bool httpsOnly)
    {
        items ??= [];
        if (items.Count > 12) throw new DomainException($"{label}: حداکثر ۱۲ مورد مجاز است.");
        return items.Select(i => new LinkItem(
            Validation.Required(i.Label, $"عنوان {label}", 60), SafeUrl(i.Url, label, httpsOnly))).ToList();
    }

    static void Apply(SiteSettings s, SiteSettingsDto d)
    {
        var badges = (d.TrustBadges ?? []).ToList();
        if (badges.Count > 8) throw new DomainException("نمادها: حداکثر ۸ مورد مجاز است.");

        s.SiteName = Validation.Required(d.SiteName, "نام سایت", 100);
        s.SiteTitle = Validation.Required(d.SiteTitle, "عنوان سایت", 200);
        s.SiteDescription = Opt(d.SiteDescription, 500, "توضیحات سایت");
        s.LogoUrl = OptUrl(d.LogoUrl, "لوگو");
        s.LogoDarkUrl = OptUrl(d.LogoDarkUrl, "لوگوی تیره");
        s.FaviconUrl = OptUrl(d.FaviconUrl, "فاوآیکون");
        s.Phone = Opt(d.Phone, 50, "شماره تماس");
        s.Phone2 = Opt(d.Phone2, 50, "شماره تماس دوم");
        s.Email = Validation.OptionalEmail(d.Email);
        s.Address = Opt(d.Address, 500, "آدرس");
        s.WorkingHours = Opt(d.WorkingHours, 200, "ساعات کاری");
        s.FooterAbout = Opt(d.FooterAbout, 1000, "متن معرفی");
        s.Copyright = Validation.Required(d.Copyright, "متن کپی‌رایت", 300);
        s.FooterLinksJson = JsonSerializer.Serialize(Links(d.FooterLinks, "لینک دسترسی سریع", false), Json);
        s.SocialLinksJson = JsonSerializer.Serialize(Links(d.SocialLinks, "لینک شبکه اجتماعی", true), Json);
        s.TrustBadgesJson = JsonSerializer.Serialize(badges.Select(b => new BadgeItem(
            Validation.Required(b.Label, "عنوان نماد", 60), OptUrl(b.ImageUrl, "تصویر نماد"), OptUrl(b.Url, "لینک نماد"))).ToList(), Json);
        s.ShowAbout = d.ShowAbout; s.ShowQuickLinks = d.ShowQuickLinks; s.ShowCategories = d.ShowCategories; s.ShowContact = d.ShowContact;
        s.ShowHours = d.ShowHours; s.ShowSocial = d.ShowSocial; s.ShowTrustBadges = d.ShowTrustBadges;
        s.PrimaryColor = Color(d.PrimaryColor, "رنگ اصلی");
        s.SecondaryColor = Color(d.SecondaryColor, "رنگ ثانویه");
        s.AccentColor = Color(d.AccentColor, "رنگ تأکیدی");
        s.UpdatedAt = DateTime.UtcNow;
    }

    [HttpPut("admin/site-settings"), Authorize(Roles = AppRoles.Settings)]
    public async Task<IActionResult> Update(SiteSettingsDto dto, CancellationToken ct)
    {
        var s = await LoadAsync(ct);
        Apply(s, dto);
        ledger.Audit(User.GetUserId(), "SiteSettingsUpdate", "SiteSettings", 1);
        await db.SaveChangesAsync(ct);
        return Ok(ToDto(s));
    }

    [HttpPost("admin/site-settings/reset"), Authorize(Roles = AppRoles.Settings)]
    public async Task<IActionResult> Reset(CancellationToken ct)
    {
        var s = await LoadAsync(ct);
        var d = SiteSettings.CreateDefault();
        // مقادیر پیش‌فرض را روی همان ردیف می‌نویسیم تا ردیف دوم ساخته نشود.
        db.Entry(s).CurrentValues.SetValues(d);
        ledger.Audit(User.GetUserId(), "SiteSettingsReset", "SiteSettings", 1);
        await db.SaveChangesAsync(ct);
        return Ok(ToDto(s));
    }
}
