using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;
using ReactApp1.Server.Services;

namespace ReactApp1.Server.Controllers;

public record StaffCreateDto(string UserName, string FullName, string Password, UserRole Role);
public record UserUpdateDto(UserRole Role, bool IsActive, string? NewPassword);

/// مدیریت کاربران. فقط SuperAdmin می‌تواند نقش مدیر/مدیر ارشد بدهد یا بگیرد؛ کاربر نمی‌تواند خودش را غیرفعال یا تنزل دهد.
[ApiController, Route("api/admin/users"), Authorize(Roles = AppRoles.Settings)]
public class UsersAdminController(AppDbContext db, IPasswordHasher<AppUser> hasher, LedgerService ledger) : ControllerBase
{
    static bool IsTopRole(UserRole r) => r is UserRole.SuperAdmin or UserRole.Admin;
    bool IsSuper => User.IsInRole(nameof(UserRole.SuperAdmin));

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? search, [FromQuery] bool? staff, CancellationToken ct)
    {
        var q = db.Users.AsNoTracking().AsQueryable();
        if (staff == true) q = q.Where(u => u.Role != UserRole.Customer);
        if (staff == false) q = q.Where(u => u.Role == UserRole.Customer);
        if (!string.IsNullOrWhiteSpace(search)) q = q.Where(u => u.UserName.Contains(search) || u.FullName.Contains(search));
        return Ok(await q.OrderByDescending(u => u.Id).Take(200)
            .Select(u => new { u.Id, u.UserName, u.FullName, Role = u.Role.ToString(), u.IsActive, u.CreatedAt }).ToListAsync(ct));
    }

    [HttpPost]
    public async Task<IActionResult> CreateStaff(StaffCreateDto d, CancellationToken ct)
    {
        if (d.Role == UserRole.Customer) throw new DomainException("برای ساخت حساب کارمندی نقش کارمندی انتخاب کنید.");
        if (IsTopRole(d.Role) && !IsSuper) throw new DomainException("فقط مدیر ارشد می‌تواند مدیر بسازد.", 403);
        var userName = Validation.Required(d.UserName, "نام کاربری", 50).ToLowerInvariant();
        if (userName.Any(char.IsWhiteSpace)) throw new DomainException("نام کاربری نباید فاصله داشته باشد.");
        var name = Validation.Required(d.FullName, "نام", 100);
        var pwd = Validation.Password(d.Password);
        if (await db.Users.AnyAsync(u => u.UserName == userName, ct)) throw new DomainException("این نام کاربری قبلاً ثبت شده است.", 409);
        var u = new AppUser { UserName = userName, FullName = name, Role = d.Role };
        u.PasswordHash = hasher.HashPassword(u, pwd);
        db.Users.Add(u);
        ledger.Audit(User.GetUserId(), "UserCreate", "AppUser", null, $"{userName}:{d.Role}");
        await db.SaveChangesAsync(ct);
        return Ok(new { u.Id });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UserUpdateDto d, CancellationToken ct)
    {
        var u = await db.Users.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("کاربر یافت نشد.", 404);
        var me = User.GetUserId();
        if ((IsTopRole(u.Role) || IsTopRole(d.Role)) && !IsSuper) throw new DomainException("فقط مدیر ارشد می‌تواند مدیران را تغییر دهد.", 403);
        if (u.Role == UserRole.Customer && d.Role != UserRole.Customer) throw new DomainException("حساب مشتری به کارمند تبدیل نمی‌شود.");
        if (u.Role != UserRole.Customer && d.Role == UserRole.Customer) throw new DomainException("حساب کارمند به مشتری تبدیل نمی‌شود.");
        if (u.Id == me && (!d.IsActive || d.Role != u.Role)) throw new DomainException("نمی‌توانید حساب یا نقش خودتان را تغییر دهید.");
        if (u.Role == UserRole.SuperAdmin && (d.Role != UserRole.SuperAdmin || !d.IsActive)
            && await db.Users.CountAsync(x => x.Role == UserRole.SuperAdmin && x.IsActive && x.Id != id, ct) == 0)
            throw new DomainException("حداقل یک مدیر ارشد فعال باید بماند.");

        u.Role = d.Role; u.IsActive = d.IsActive;
        if (!string.IsNullOrEmpty(d.NewPassword)) u.PasswordHash = hasher.HashPassword(u, Validation.Password(d.NewPassword));
        ledger.Audit(me, "UserUpdate", "AppUser", u.Id, $"{u.UserName}:{u.Role}:{(u.IsActive ? "active" : "inactive")}{(string.IsNullOrEmpty(d.NewPassword) ? "" : ":pwd")}");
        await db.SaveChangesAsync(ct);
        return Ok(new { u.Id });
    }
}
