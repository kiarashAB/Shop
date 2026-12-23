namespace ReactApp1.Server.Domain;

// ---- فروشگاه: آدرس، سبد، ارسال، تخفیف، سفارش. مبالغ «ریال» و Decimal(18,0) (تبدیل به تومان فقط در UI) ----

public class Address
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Title { get; set; } = "";
    public string RecipientName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Province { get; set; } = "";
    public string City { get; set; } = "";
    public string? PostalCode { get; set; }
    public string FullAddress { get; set; } = "";
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; } = true;          // حذف منطقی؛ سفارش‌ها اسنپ‌شات آدرس دارند
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// سبد خرید کاربر واردشده. فقط شناسهٔ محصول و تعداد؛ قیمت و موجودی همیشه سمت سرور دوباره محاسبه می‌شود.
public class Cart
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public List<CartItem> Items { get; set; } = [];
}

public class CartItem
{
    public int Id { get; set; }
    public int CartId { get; set; }
    public int ProductId { get; set; }
    public int Quantity { get; set; }
}

public class ShippingMethod
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

/// Value: برای Percent عدد صحیح ۱ تا ۱۰۰؛ برای FixedAmount مبلغ به ریال.
public class Discount
{
    public int Id { get; set; }
    public string Code { get; set; } = "";               // همیشه با حروف بزرگ ذخیره می‌شود
    public DiscountType Type { get; set; }
    public decimal Value { get; set; }
    public decimal MinOrderAmount { get; set; }
    public int? MaxUses { get; set; }
    public int UsedCount { get; set; }
    public DateTime? StartsAt { get; set; }
    public DateTime? EndsAt { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Order
{
    public int Id { get; set; }
    public string Number { get; set; } = "";
    public int UserId { get; set; }
    public int PartyId { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.PendingPayment;

    // اسنپ‌شات آدرس و روش ارسال در لحظهٔ ثبت سفارش
    public string RecipientName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Province { get; set; } = "";
    public string City { get; set; } = "";
    public string? PostalCode { get; set; }
    public string FullAddress { get; set; } = "";
    public int? ShippingMethodId { get; set; }
    public string ShippingMethodName { get; set; } = "";

    public decimal Subtotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal ShippingCost { get; set; }
    public decimal Total { get; set; }
    public decimal PaidAmount { get; set; }
    public string? DiscountCode { get; set; }
    public string? Note { get; set; }

    public string IdempotencyKey { get; set; } = "";
    public int? FinancialDocumentId { get; set; }        // سند فروش (مشتری بدهکار / فروش + بهای تمام‌شده / موجودی)
    public FinancialDocument? FinancialDocument { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CancelledAt { get; set; }
    public string? CancelReason { get; set; }
    public Guid ConcurrencyStamp { get; set; } = Guid.NewGuid();

    public List<OrderItem> Items { get; set; } = [];
    public List<OrderStatusHistory> History { get; set; } = [];
    public Shipment? Shipment { get; set; }
}

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    public string ProductName { get; set; } = "";
    public string Sku { get; set; } = "";
    public string? Slug { get; set; }
    public string? ImageUrl { get; set; }
    public int Quantity { get; set; }
    public decimal ListPrice { get; set; }               // قیمت قبل از تخفیف محصول
    public decimal UnitPrice { get; set; }               // قیمت نهایی واحد
    public decimal LineTotal { get; set; }
    public decimal UnitCost { get; set; }                // بهای تمام‌شدهٔ میانگین در لحظهٔ فروش
    public int WarehouseId { get; set; }
}

public class OrderStatusHistory
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public OrderStatus? FromStatus { get; set; }
    public OrderStatus ToStatus { get; set; }
    public int? ChangedByUserId { get; set; }
    public DateTime At { get; set; } = DateTime.UtcNow;
    public string? Note { get; set; }
}

public class Shipment
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public string Carrier { get; set; } = "";
    public string TrackingCode { get; set; } = "";
    public DateTime ShippedAt { get; set; } = DateTime.UtcNow;
    public string? Note { get; set; }
}

/// توکن یک‌بارمصرف بازیابی رمز. فقط هش SHA-256 توکن ذخیره می‌شود (نشت دیتابیس لینک قابل‌استفاده نمی‌دهد).
public class PasswordResetToken
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public AppUser? User { get; set; }
    public string TokenHash { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }
    public DateTime? UsedAt { get; set; }
}

/// تنظیمات عمومی سایت (هدر، فوتر، اطلاعات تماس و رنگ‌بندی). فقط یک ردیف با Id=1 وجود دارد.
public class SiteSettings
{
    public int Id { get; set; } = 1;
    [System.ComponentModel.DataAnnotations.MaxLength(100)]
    public string SiteName { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(200)]
    public string SiteTitle { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(500)]
    public string? SiteDescription { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(500)]
    public string? LogoUrl { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(500)]
    public string? LogoDarkUrl { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(500)]
    public string? FaviconUrl { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(50)]
    public string? Phone { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(50)]
    public string? Phone2 { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(150)]
    public string? Email { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(500)]
    public string? Address { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(200)]
    public string? WorkingHours { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(1000)]
    public string? FooterAbout { get; set; }
    public string FooterLinksJson { get; set; } = "[]";
    public string SocialLinksJson { get; set; } = "[]";
    public string TrustBadgesJson { get; set; } = "[]";
    [System.ComponentModel.DataAnnotations.MaxLength(300)]
    public string Copyright { get; set; } = "";
    public bool ShowAbout { get; set; } = true;
    public bool ShowQuickLinks { get; set; } = true;
    public bool ShowCategories { get; set; } = true;
    public bool ShowContact { get; set; } = true;
    public bool ShowHours { get; set; } = true;
    public bool ShowSocial { get; set; } = true;
    public bool ShowTrustBadges { get; set; } = true;
    [System.ComponentModel.DataAnnotations.MaxLength(7)]
    public string PrimaryColor { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(7)]
    public string SecondaryColor { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(7)]
    public string AccentColor { get; set; } = "";
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public static SiteSettings CreateDefault() => new()
    {
        Id = 1,
        SiteName = "گلرخ",
        SiteTitle = "گلرخ | فروشگاه اینترنتی لوازم آرایشی و بهداشتی",
        SiteDescription = "خرید آنلاین لوازم آرایشی، مراقبت پوست و مو، عطر و بهداشتی با ضمانت اصالت کالا.",
        FooterAbout = "گلرخ فروشگاه اینترنتی لوازم آرایشی و بهداشتی است. محصولات اصل را با قیمت شفاف و ارسال مطمئن تحویل می‌گیرید.",
        FooterLinksJson = "[{\"label\":\"صفحه اصلی\",\"url\":\"/\"},{\"label\":\"فروشگاه\",\"url\":\"/shop\"},{\"label\":\"سبد خرید\",\"url\":\"/cart\"},{\"label\":\"حساب کاربری\",\"url\":\"/account\"}]",
        Copyright = "© {year} گلرخ. تمامی حقوق محفوظ است.",
        PrimaryColor = "#FFCED8",
        SecondaryColor = "#FFF4DE",
        AccentColor = "#FFE8C4",
        UpdatedAt = DateTime.UtcNow,
    };
}

/// بخش‌های صفحهٔ اصلی. Key ثابت است (نوع بخش)؛ مدیر عنوان، ترتیب، فعال بودن و (برای «پیشنهادی») محصولات را تعیین می‌کند.
public class HomeSection
{
    public int Id { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(50)]
    public string Key { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(100)]
    public string Title { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(100)]
    public string? Accent { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(300)]
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; }
    public int Limit { get; set; } = 8;
    public string ProductIdsJson { get; set; } = "[]";

    public static List<HomeSection> CreateDefaults() =>
    [
        new() { Key = "stories", Title = "تازه‌های فروشگاه", SortOrder = 0, Limit = 12 },
        new() { Key = "hero", Title = "بنر اصلی", SortOrder = 1 },
        new() { Key = "promo", Title = "بنرهای تبلیغاتی", SortOrder = 2 },
        new() { Key = "categories", Title = "دسته‌بندی", Accent = "محصولات", SortOrder = 3 },
        new() { Key = "bestsellers", Title = "پرفروش‌ترین", Accent = "محصولات", SortOrder = 4, Limit = 8 },
        new() { Key = "newest", Title = "جدیدترین", Accent = "محصولات", SortOrder = 5, Limit = 8 },
        new() { Key = "discounted", Title = "محصولات", Accent = "تخفیف‌دار", SortOrder = 6, Limit = 8 },
        new() { Key = "featured", Title = "پیشنهاد", Accent = "ویژه", SortOrder = 7, IsActive = false, Limit = 8 },
        new() { Key = "consult", Title = "درخواست مشاوره", Description = "نام و شماره تماس خود را بگذارید تا کارشناسان ما با شما تماس بگیرند.", SortOrder = 8 },
        new() { Key = "brands", Title = "برندهای", Accent = "فروشگاه", SortOrder = 9 },
        new() { Key = "faq", Title = "سؤالات", Accent = "متداول", SortOrder = 10 },
    ];
}

public class FaqItem
{
    public int Id { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(300)]
    public string Question { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(2000)]
    public string Answer { get; set; } = "";
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

/// درخواست مشاوره / استعلام که مشتری از صفحهٔ اصلی ثبت می‌کند (Kind: consult | inquiry | other، Status: New | InProgress | Done).
public class ContactRequest
{
    public int Id { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(100)]
    public string Name { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(20)]
    public string Phone { get; set; } = "";
    [System.ComponentModel.DataAnnotations.MaxLength(30)]
    public string Kind { get; set; } = "consult";
    [System.ComponentModel.DataAnnotations.MaxLength(1000)]
    public string? Message { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(20)]
    public string Status { get; set; } = "New";
    [System.ComponentModel.DataAnnotations.MaxLength(500)]
    public string? AdminNote { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
