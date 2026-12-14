using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;
using ReactApp1.Server.Services;

namespace ReactApp1.Server.Controllers;

[ApiController, Route("api/auth")]
public class AuthController(AppDbContext db, IPasswordHasher<AppUser> hasher, IEmailSender email, IConfiguration config, IHostEnvironment env, ILogger<AuthController> log) : ControllerBase
{
    const string ForgotMessage = "اگر برای این حساب ایمیل ثبت شده باشد، لینک بازیابی رمز به آن ارسال می‌شود. اگر ایمیلی ثبت نکرده‌اید با فروشگاه تماس بگیرید.";
    static string Hash(string token) => Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(token)));

    /// درخواست لینک بازیابی رمز (فقط حساب مشتری). پاسخ همیشه یکسان است تا وجود یا نبود حساب لو نرود.
    [HttpPost("forgot-password"), AllowAnonymous, EnableRateLimiting("auth")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordDto dto, CancellationToken ct)
    {
        string phone;
        try { phone = Validation.NormalizePhone(dto.Identifier); }
        catch (DomainException) { return Ok(new { message = ForgotMessage }); }

        var user = await db.Users.FirstOrDefaultAsync(u => u.UserName == phone && u.IsActive && u.Role == UserRole.Customer, ct);
        var to = user is null ? null : await db.Parties.AsNoTracking().Where(p => p.UserId == user.Id).Select(p => p.Email).FirstOrDefaultAsync(ct);
        if (user is null || string.IsNullOrWhiteSpace(to)) return Ok(new { message = ForgotMessage });

        // توکن‌های قبلی باطل می‌شوند؛ هر درخواست فقط یک لینک معتبر دارد.
        var now = DateTime.UtcNow;
        foreach (var old in await db.PasswordResetTokens.Where(t => t.UserId == user.Id && t.UsedAt == null).ToListAsync(ct)) old.UsedAt = now;

        var token = Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32)).Replace('+', '-').Replace('/', '_').TrimEnd('=');
        db.PasswordResetTokens.Add(new PasswordResetToken { UserId = user.Id, TokenHash = Hash(token), ExpiresAt = now.AddMinutes(30) });
        db.AuditLogs.Add(new AuditLog { UserId = user.Id, Action = "PasswordResetRequest", Entity = "AppUser", EntityId = user.Id });
        await db.SaveChangesAsync(ct);

        var baseUrl = (config["App:PublicUrl"] ?? "https://localhost:22324").TrimEnd('/');
        var link = $"{baseUrl}/reset-password?token={token}";
        try
        {
            await email.SendAsync(to, "بازیابی رمز عبور گلرخ",
                $"برای تعیین رمز جدید روی لینک زیر بزنید (۳۰ دقیقه اعتبار دارد):\n{link}\n\nاگر شما درخواست نداده‌اید، این ایمیل را نادیده بگیرید.", ct);
            // فقط در توسعه (بدون SMTP) لینک برای تست در لاگ دیده می‌شود.
            if (env.IsDevelopment()) log.LogInformation("Password reset link for {User}: {Link}", user.UserName, link);
        }
        catch (Exception ex) { log.LogError(ex, "ارسال ایمیل بازیابی رمز ناموفق بود."); }
        return Ok(new { message = ForgotMessage });
    }

    [HttpPost("reset-password"), AllowAnonymous, EnableRateLimiting("auth")]
    public async Task<IActionResult> ResetPassword(ResetPasswordDto dto, CancellationToken ct)
    {
        var password = Validation.Password(dto.NewPassword);
        var hash = Hash((dto.Token ?? "").Trim());
        var now = DateTime.UtcNow;
        var t = await db.PasswordResetTokens.Include(x => x.User).FirstOrDefaultAsync(x => x.TokenHash == hash, ct);
        if (t is null || t.UsedAt != null || t.ExpiresAt < now || t.User is null || !t.User.IsActive || t.User.Role != UserRole.Customer)
            throw new DomainException("لینک بازیابی نامعتبر یا منقضی شده است. دوباره درخواست دهید.", 400);

        t.User.PasswordHash = hasher.HashPassword(t.User, password);
        t.UsedAt = now;
        db.AuditLogs.Add(new AuditLog { UserId = t.UserId, Action = "PasswordReset", Entity = "AppUser", EntityId = t.UserId });
        await db.SaveChangesAsync(ct);
        return Ok(new { message = "رمز عبور تغییر کرد. اکنون وارد شوید." });
    }

    [HttpPost("login"), AllowAnonymous, EnableRateLimiting("auth")]
    public async Task<IActionResult> Login(LoginDto dto, CancellationToken ct)
    {
        // مشتری با شماره موبایل (ارقام فارسی هم پذیرفته می‌شود)، کارکنان با نام کاربری وارد می‌شوند.
        var loginName = (dto.UserName ?? "").Trim();
        try { loginName = Validation.NormalizePhone(loginName); } catch (DomainException) { }
        var u = await db.Users.FirstOrDefaultAsync(x => x.UserName == loginName && x.IsActive, ct);
        if (u is null || hasher.VerifyHashedPassword(u, u.PasswordHash, dto.Password) == PasswordVerificationResult.Failed)
            return Unauthorized(new { title = "نام کاربری یا رمز عبور اشتباه است." });

        await SignInAsync(u);

        db.AuditLogs.Add(new AuditLog { UserId = u.Id, Action = "Login", Entity = "AppUser", EntityId = u.Id });
        await db.SaveChangesAsync(ct);
        return Ok(new { userName = u.UserName, fullName = u.FullName, role = u.Role.ToString() });
    }

    /// ثبت‌نام مشتری: حساب کاربری (نقش Customer) + پروفایل مشتری در دفتر طرف‌حساب‌ها. نام کاربری همان شمارهٔ موبایل است.
    [HttpPost("register"), AllowAnonymous, EnableRateLimiting("auth")]
    public async Task<IActionResult> Register(RegisterDto dto, CancellationToken ct)
    {
        var phone = Validation.NormalizePhone(dto.Phone);
        var name = Validation.Required(dto.FullName, "نام و نام خانوادگی", 100);
        var email = Validation.OptionalEmail(dto.Email);
        var password = Validation.Password(dto.Password);
        if (await db.Users.AnyAsync(x => x.UserName == phone, ct))
            throw new DomainException("با این شماره قبلاً ثبت‌نام شده است. وارد شوید.", 409);

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var user = new AppUser { UserName = phone, FullName = name, Role = UserRole.Customer };
        user.PasswordHash = hasher.HashPassword(user, password);
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);

        // اگر مدیر قبلاً این شماره را به‌عنوان مشتری (بدون حساب) ثبت کرده، همان پروفایل و سوابقش به حساب جدید وصل می‌شود.
        var party = await db.Parties.FirstOrDefaultAsync(p => p.Phone == phone && p.IsCustomer && p.UserId == null, ct);
        if (party is null)
        {
            party = new Party { Name = name, Phone = phone, Email = email, IsCustomer = true };
            db.Parties.Add(party);
        }
        party.UserId = user.Id;
        db.AuditLogs.Add(new AuditLog { UserId = user.Id, Action = "Register", Entity = "AppUser", EntityId = user.Id });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        await SignInAsync(user);
        return Ok(new { userName = user.UserName, fullName = user.FullName, role = user.Role.ToString() });
    }

    Task SignInAsync(AppUser u)
    {
        var identity = new ClaimsIdentity(
            [new(ClaimTypes.NameIdentifier, u.Id.ToString()), new(ClaimTypes.Name, u.UserName), new(ClaimTypes.Role, u.Role.ToString())],
            CookieAuthenticationDefaults.AuthenticationScheme);
        return HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identity));
    }

    [HttpPost("logout"), Authorize]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return NoContent();
    }

    [HttpGet("me"), Authorize]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var id = User.GetUserId();
        var u = await db.Users.AsNoTracking().Where(x => x.Id == id)
            .Select(x => new { x.UserName, x.FullName, x.Role }).FirstOrDefaultAsync(ct);
        return u is null ? Unauthorized() : Ok(u);
    }
}
