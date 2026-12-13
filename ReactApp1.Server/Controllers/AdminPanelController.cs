using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;
using ReactApp1.Server.Domain;
using ReactApp1.Server.Infrastructure;

namespace ReactApp1.Server.Controllers;

/// داده‌های پیشخوان پنل مدیریت و فهرست‌های کمکی فرم‌ها.
[ApiController, Route("api/admin"), Authorize(Roles = "SuperAdmin,Admin,ProductManager,OrderManager,InventoryManager,Accountant,Support,ContentManager")]
public class AdminPanelController(AppDbContext db) : ControllerBase
{
    const int LowStockThreshold = 5;

    [HttpGet("stats")]
    public async Task<IActionResult> Stats(CancellationToken ct)
    {
        var byStatus = await db.Orders.AsNoTracking().GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() }).ToListAsync(ct);
        var today = DateTime.UtcNow.Date;
        var todayOrders = await db.Orders.AsNoTracking().CountAsync(o => o.CreatedAt >= today, ct);
        var sales = await db.Orders.AsNoTracking().Where(o => o.Status != OrderStatus.Cancelled).SumAsync(o => (decimal?)o.Total, ct) ?? 0;
        var paid = await db.Orders.AsNoTracking().Where(o => o.Status != OrderStatus.Cancelled).SumAsync(o => (decimal?)o.PaidAmount, ct) ?? 0;
        var products = await db.Products.AsNoTracking().CountAsync(ct);
        var customers = await db.Users.AsNoTracking().CountAsync(u => u.Role == UserRole.Customer, ct);
        var lowStock = await db.Products.AsNoTracking().Where(p => p.IsPublished && p.StockQuantity <= LowStockThreshold)
            .OrderBy(p => p.StockQuantity).Take(8)
            .Select(p => new { p.Id, p.Name, p.Sku, p.StockQuantity }).ToListAsync(ct);
        var recent = await db.Orders.AsNoTracking().OrderByDescending(o => o.Id).Take(6)
            .Select(o => new { o.Id, o.Number, o.RecipientName, o.Total, Status = o.Status.ToString(), o.CreatedAt }).ToListAsync(ct);

        return Ok(new
        {
            orders = byStatus.ToDictionary(x => x.Status.ToString(), x => x.Count),
            todayOrders, sales, paid, products, customers, lowStockThreshold = LowStockThreshold, lowStock, recent
        });
    }

    [HttpGet("brands")]
    public async Task<IActionResult> Brands(CancellationToken ct) =>
        Ok(await db.Brands.AsNoTracking().OrderBy(b => b.Name).Select(b => new { b.Id, b.Name }).ToListAsync(ct));
}
