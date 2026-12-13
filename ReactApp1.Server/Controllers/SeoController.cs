using System.Security;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReactApp1.Server.Data;

namespace ReactApp1.Server.Controllers;

/// robots.txt و sitemap.xml برای موتورهای جستجو (آدرس پایه از همان درخواست گرفته می‌شود).
[ApiController, AllowAnonymous]
public class SeoController(AppDbContext db) : ControllerBase
{
    string Base => $"{Request.Scheme}://{Request.Host}";

    [HttpGet("/robots.txt")]
    public ContentResult Robots() => Content(
        $"User-agent: *\nDisallow: /admin\nDisallow: /account\nDisallow: /cart\nDisallow: /checkout\nDisallow: /api/\nSitemap: {Base}/sitemap.xml\n",
        "text/plain", Encoding.UTF8);

    [HttpGet("/sitemap.xml")]
    public async Task<ContentResult> Sitemap(CancellationToken ct)
    {
        var sb = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        void Add(string path) => sb.Append("<url><loc>").Append(SecurityElement.Escape(Base + path)).Append("</loc></url>\n");

        Add("/");
        Add("/shop");
        foreach (var slug in await db.Categories.AsNoTracking().Where(c => c.IsActive).Select(c => c.Slug).ToListAsync(ct))
            Add("/shop?category=" + Uri.EscapeDataString(slug));
        foreach (var slug in await db.Products.AsNoTracking().Where(p => p.IsPublished).Select(p => p.Slug).ToListAsync(ct))
            Add("/product/" + Uri.EscapeDataString(slug));

        sb.Append("</urlset>");
        return Content(sb.ToString(), "application/xml", Encoding.UTF8);
    }
}
