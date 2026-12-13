using System.Net;
using System.Security.Claims;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;
using ReactApp1.Server.Services;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;

// ---------------------------------------------------------------
// Kestrel
// ---------------------------------------------------------------
builder.WebHost.ConfigureKestrel(options =>
{
    options.AddServerHeader = false;
    options.Limits.MaxRequestBodySize = 1 * 1024 * 1024; // 1MB
});

<<<<<<< HEAD


var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();

if (allowedOrigins == null || allowedOrigins.Length == 0)
=======
// ---------------------------------------------------------------
// Database
// ---------------------------------------------------------------
var connectionString = config.GetConnectionString("Default")
    ?? throw new InvalidOperationException(
        "ConnectionStrings:Default تنظیم نشده است (appsettings.Development.json یا user-secrets).");

builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlServer(connectionString));

// ---------------------------------------------------------------
// CORS (فرانت با کوکی کار می‌کند، پس Origin باید مشخص باشد)
// برای هاست: Cors:AllowedOrigins را تنظیم کنید.
// ---------------------------------------------------------------
var allowedOrigins = config.GetSection("Cors:AllowedOrigins").Get<string[]>();
if (allowedOrigins is null || allowedOrigins.Length == 0)
>>>>>>> 4d236250380fbb38841e9bea2726fd5db70f75f9
{
    allowedOrigins =
    [
        "https://localhost:22324",
        "http://localhost:22324",
        "https://localhost:5173",
        "http://localhost:5173"
    ];
}

builder.Services.AddCors(options =>
    options.AddPolicy("Frontend", policy => policy
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials()));

// ---------------------------------------------------------------
// Authentication (کوکی HttpOnly؛ توکنی در مرورگر نگه‌داری نمی‌شود)
// ---------------------------------------------------------------
builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "Shop.Auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.SlidingExpiration = true;

        // برای API به‌جای ریدایرکت، کد وضعیت برمی‌گردد
        options.Events.OnRedirectToLogin = ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };

        // در هر درخواست، فعال بودن و نقش کاربر با دیتابیس چک می‌شود.
        options.Events.OnValidatePrincipal = async ctx =>
        {
            var idText = ctx.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(idText, out var userId))
            {
                ctx.RejectPrincipal();
                await ctx.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                return;
            }

            var db = ctx.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
            var account = await db.Users
                .AsNoTracking()
                .Where(u => u.Id == userId)
                .Select(u => new { u.IsActive, u.Role })
                .FirstOrDefaultAsync();

            var cookieRole = ctx.Principal?.FindFirst(ClaimTypes.Role)?.Value;
            if (account is null || !account.IsActive || account.Role.ToString() != cookieRole)
            {
                ctx.RejectPrincipal();
                await ctx.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            }
        };
    });

builder.Services.AddAuthorization();

// ---------------------------------------------------------------
// Services
// ---------------------------------------------------------------
builder.Services.AddScoped<LedgerService>();
builder.Services.AddScoped<InventoryService>();
builder.Services.AddScoped<PaymentService>();
builder.Services.AddScoped<PurchaseService>();
builder.Services.AddScoped<CartService>();
builder.Services.AddScoped<OrderService>();
builder.Services.AddSingleton<IPasswordHasher<AppUser>, PasswordHasher<AppUser>>();

// ---------------------------------------------------------------
// پشت Reverse Proxy (پیش‌فرض خاموش)
// فعال‌سازی: ForwardedHeaders:Enabled=true و ForwardedHeaders:KnownProxies
// ---------------------------------------------------------------
var forwardedEnabled = config.GetValue<bool>("ForwardedHeaders:Enabled");
if (forwardedEnabled)
{
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

        foreach (var proxy in config.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>() ?? [])
        {
            if (IPAddress.TryParse(proxy, out var address))
                options.KnownProxies.Add(address);
        }
    });
}

// ---------------------------------------------------------------
// Rate Limiting
// ---------------------------------------------------------------
static string ClientIp(HttpContext http) =>
    http.Connection.RemoteIpAddress?.ToString() ?? "unknown";

static string RateKey(HttpContext http) =>
    http.User.Identity?.IsAuthenticated == true
        ? "u:" + http.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
        : "ip:" + ClientIp(http);

static FixedWindowRateLimiterOptions PerMinute(int permits) =>
    new() { PermitLimit = permits, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 };

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (ctx, token) =>
    {
        ctx.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await ctx.HttpContext.Response.WriteAsJsonAsync(
            new { message = "تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید." }, token);
    };

    // ورود/ثبت‌نام
    options.AddPolicy("auth", http =>
        RateLimitPartition.GetFixedWindowLimiter("ip:" + ClientIp(http), _ => PerMinute(10)));

    // جستجو
    options.AddPolicy("search", http =>
        RateLimitPartition.GetFixedWindowLimiter(RateKey(http), _ => PerMinute(90)));

    // سقف کلی
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http =>
        RateLimitPartition.GetFixedWindowLimiter(RateKey(http), _ => PerMinute(600)));
});

// ---------------------------------------------------------------
// MVC / errors
// ---------------------------------------------------------------
builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ApiExceptionHandler>();

// ===============================================================
var app = builder.Build();
// ===============================================================

app.UseDefaultFiles();
app.MapStaticAssets();

if (app.Environment.IsDevelopment())
    app.MapOpenApi();
else
    app.UseHsts();

app.UseExceptionHandler();

if (forwardedEnabled)
    app.UseForwardedHeaders();

app.UseHttpsRedirection();
app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseCors("Frontend");
app.UseMiddleware<OriginCheckMiddleware>((object)allowedOrigins);
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();

app.MapControllers();
app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("/index.html");

using (var scope = app.Services.CreateScope())
{
    await DbInitializer.InitializeAsync(
        scope.ServiceProvider, app.Configuration, migrate: app.Environment.IsDevelopment());
}

app.Run();

public partial class Program;
