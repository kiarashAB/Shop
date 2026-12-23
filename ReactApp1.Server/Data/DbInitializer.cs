using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Domain;

namespace ReactApp1.Server.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(IServiceProvider sp, IConfiguration cfg, bool migrate)
    {
        var db = sp.GetRequiredService<AppDbContext>();
        var log = sp.GetRequiredService<ILoggerFactory>().CreateLogger("DbInitializer");
        if (migrate)
        {
            // اگر Migration ساخته شده باشد همان اعمال می‌شود؛ در غیر این صورت (توسعهٔ محلی) دیتابیس و جدول‌ها از روی مدل ساخته می‌شوند.
            if (db.Database.GetMigrations().Any())
            {
                // دیتابیسی که قبلاً با EnsureCreated ساخته شده تاریخچهٔ Migration ندارد و MigrateAsync روی آن با «There is already an object named …» می‌شکند.
                if (!(await db.Database.GetAppliedMigrationsAsync()).Any()
                    && await db.Database.SqlQueryRaw<int>("SELECT COUNT(*) AS [Value] FROM sys.tables WHERE name = 'Users'").SingleAsync() > 0)
                {
                    throw new InvalidOperationException("دیتابیس از قبل بدون Migration ساخته شده است. در توسعهٔ محلی دیتابیس GolrokhShop را یک‌بار Drop کنید تا با Migration ساخته شود.");
                }
                await db.Database.MigrateAsync();
            }
            else
            {
                await db.Database.EnsureCreatedAsync();
                // EnsureCreated جدول‌های جدید را به دیتابیس قدیمی اضافه نمی‌کند؛ اگر ساختار قدیمی باشد صریح خطا بدهیم.
                try { await db.Orders.AsNoTracking().Select(o => o.Id).FirstOrDefaultAsync(); await db.Carts.AsNoTracking().Select(c => c.Id).FirstOrDefaultAsync(); await db.PasswordResetTokens.AsNoTracking().Select(t => t.Id).FirstOrDefaultAsync(); }
                catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number is 208 or 207)
                {
                    throw new InvalidOperationException("ساختار دیتابیس با مدل فعلی هم‌خوان نیست. در توسعهٔ محلی دیتابیس GolrokhShop را یک‌بار Drop کنید تا از نو ساخته شود.", ex);
                }
            }
        }

        await SeedReferenceDataAsync(db);

        if (!await db.Users.AnyAsync())
        {
            var pwd = cfg["Seed:AdminPassword"];
            if (string.IsNullOrWhiteSpace(pwd) || pwd.Length < 10)
            {
                log.LogWarning("کاربر مدیر ساخته نشد: Seed:AdminPassword (حداقل ۱۰ کاراکتر) تنظیم نشده است.");
                return;
            }
            var hasher = sp.GetRequiredService<IPasswordHasher<AppUser>>();
            var admin = new AppUser { UserName = cfg["Seed:AdminUserName"] ?? "admin", FullName = "مدیر ارشد", Role = UserRole.SuperAdmin };
            admin.PasswordHash = hasher.HashPassword(admin, pwd);
            db.Users.Add(admin);
            await db.SaveChangesAsync();
        }
    }

    /// داده‌های پایهٔ بدون وابستگی به محیط (در تست‌ها هم استفاده می‌شود). فقط اگر وجود نداشته باشند ساخته می‌شوند.
    public static async Task SeedReferenceDataAsync(AppDbContext db)
    {
        if (!await db.FinancialAccounts.AnyAsync())
        {
            db.FinancialAccounts.AddRange(
                new FinancialAccount { Code = "1010", Name = "صندوق", Kind = AccountKind.Cash },
                new FinancialAccount { Code = "1020", Name = "بانک", Kind = AccountKind.Bank },
                new FinancialAccount { Code = "1100", Name = "موجودی کالا", Kind = AccountKind.Inventory, IsSystem = true },
                new FinancialAccount { Code = "1200", Name = "حساب‌های دریافتنی (مشتریان)", Kind = AccountKind.Receivable, IsSystem = true },
                new FinancialAccount { Code = "2100", Name = "حساب‌های پرداختنی (تأمین‌کنندگان)", Kind = AccountKind.Payable, IsSystem = true },
                new FinancialAccount { Code = "4100", Name = "فروش", Kind = AccountKind.Sales, IsSystem = true },
                new FinancialAccount { Code = "5100", Name = "بهای تمام‌شدهٔ کالای فروخته‌شده", Kind = AccountKind.CostOfGoods, IsSystem = true },
                new FinancialAccount { Code = "6100", Name = "ضایعات و مصرف داخلی", Kind = AccountKind.OtherExpense, IsSystem = true });
        }
        if (!await db.Warehouses.AnyAsync()) db.Warehouses.Add(new Warehouse { Name = "انبار اصلی" });

        foreach (var key in new[] { "FD", "PAY", "PR", "WO", "OR" })
            if (!await db.DocumentCounters.AnyAsync(c => c.Key == key))
                db.DocumentCounters.Add(new DocumentCounter { Key = key });

        // هزینهٔ ارسال پیش‌فرض صفر است؛ مدیر قیمت واقعی را از «روش‌های ارسال» تنظیم می‌کند.
        if (!await db.ShippingMethods.AnyAsync())
            db.ShippingMethods.Add(new ShippingMethod { Name = "ارسال استاندارد", Description = "هزینه طبق تنظیمات فروشگاه", Price = 0, SortOrder = 0 });

        // بخش‌های جدید به دیتابیس‌های موجود هم اضافه می‌شوند (بدون دست‌زدن به بخش‌های فعلی).
        var haveKeys = await db.HomeSections.Select(s => s.Key).ToListAsync();
        var nextOrder = haveKeys.Count == 0 ? 0 : await db.HomeSections.MaxAsync(s => s.SortOrder) + 1;
        foreach (var d in HomeSection.CreateDefaults().Where(d => !haveKeys.Contains(d.Key)))
            { d.SortOrder = haveKeys.Count == 0 ? d.SortOrder : nextOrder++; db.HomeSections.Add(d); }

        if (!await db.SiteSettings.AnyAsync())
            db.SiteSettings.Add(SiteSettings.CreateDefault());

        if (!await db.Categories.AnyAsync())
        {
            string[][] cats =
            [
                ["آرایش صورت", "face-makeup"], ["آرایش چشم", "eye-makeup"], ["آرایش لب", "lip-makeup"],
                ["مراقبت پوست", "skincare"], ["مراقبت مو", "haircare"], ["عطر و ادکلن", "perfume"],
                ["بهداشت و زیبایی", "hygiene-beauty"], ["ابزار و لوازم آرایشی", "makeup-tools"],
                ["محصولات آقایان", "men-grooming"], ["سایر محصولات", "other-products"]
            ];
            for (var i = 0; i < cats.Length; i++)
                db.Categories.Add(new Category { Name = cats[i][0], Slug = cats[i][1], SortOrder = i });
        }
        await db.SaveChangesAsync();
    }
}
