using ReactApp1.Server.Domain;

namespace ReactApp1.Server.Infrastructure;

/// قواعد مشترک آدرس‌های ورودی مدیر (لینک بنر، تصویر…). فقط آدرس داخلی (/…) یا http(s)؛ هرگونه طرح دیگر مثل javascript: رد می‌شود.
public static class UrlRules
{
    public static string Safe(string? value, string label, bool required = true)
    {
        var t = (value ?? "").Trim();
        if (t.Length == 0)
        {
            if (!required) return "";
            throw new DomainException($"{label} الزامی است.");
        }
        var okInternal = t.StartsWith('/') && !t.StartsWith("//");
        var okAbsolute = Uri.TryCreate(t, UriKind.Absolute, out var u) && (u.Scheme == Uri.UriSchemeHttps || u.Scheme == Uri.UriSchemeHttp);
        if (t.Length > 500 || !(okInternal || okAbsolute))
            throw new DomainException($"{label}: آدرس معتبر نیست (باید با / یا http(s):// شروع شود).");
        return t;
    }
}
