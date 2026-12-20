import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import useApi from '../hooks/useApi';

// آدرس داخلی با Link، آدرس بیرونی با <a> (بدون جاوااسکریپت/طرح‌های ناامن؛ سرور هم اعتبارسنجی می‌کند).
function SmartLink({ to, children, className }) {
  if (to?.startsWith('/')) return <Link to={to} className={className}>{children}</Link>;
  return <a href={to} className={className} target="_blank" rel="noopener noreferrer">{children}</a>;
}

const h = 'mb-4 text-sm font-bold text-navy';
const linkCls = 'text-sm text-navy/70 transition hover:text-brand';

export default function Footer({ preview }) {
  const ctx = useSite();
  const site = preview ?? ctx?.site;
  const { data: categories } = useApi(preview ? null : '/categories');
  if (!site) return null;

  const copyright = site.copyright?.replaceAll('{year}', new Date().toLocaleDateString('fa-IR', { year: 'numeric' }));
  const topCats = (categories ?? []).filter((c) => !c.parentId).slice(0, 8);
  const links = site.footerLinks ?? [];
  const social = site.socialLinks ?? [];
  const badges = site.trustBadges ?? [];
  const hasContact = site.phone || site.phone2 || site.email || site.address;

  const columns = [
    site.showAbout && (site.footerAbout || site.siteName) && (
      <div key="about" className="sm:col-span-2 lg:col-span-1">
        {site.logoUrl
          ? <img src={site.logoUrl} alt={site.siteName} className="mb-4 h-10 w-auto" loading="lazy" />
          : <div className="mb-4 text-2xl font-light tracking-wide">{site.siteName}</div>}
        {site.footerAbout && <p className="text-sm leading-7 text-navy/70">{site.footerAbout}</p>}
      </div>
    ),
    site.showQuickLinks && links.length > 0 && (
      <div key="links"><h3 className={h}>دسترسی سریع</h3>
        <ul className="space-y-2.5">{links.map((l, i) => <li key={i}><SmartLink to={l.url} className={linkCls}>{l.label}</SmartLink></li>)}</ul></div>
    ),
    site.showCategories && topCats.length > 0 && (
      <div key="cats"><h3 className={h}>دسته‌بندی محصولات</h3>
        <ul className="space-y-2.5">{topCats.map((c) => <li key={c.id}><Link to={`/shop?category=${c.slug}`} className={linkCls}>{c.name}</Link></li>)}</ul></div>
    ),
    ((site.showContact && hasContact) || (site.showHours && site.workingHours)) && (
      <div key="contact"><h3 className={h}>تماس با ما</h3>
        <ul className="space-y-2.5 text-sm text-navy/70">
          {site.showContact && site.phone && <li>تلفن: <a href={`tel:${site.phone.replace(/[^\d+]/g, '')}`} className="hover:text-brand" dir="ltr">{site.phone}</a></li>}
          {site.showContact && site.phone2 && <li>تلفن دوم: <a href={`tel:${site.phone2.replace(/[^\d+]/g, '')}`} className="hover:text-brand" dir="ltr">{site.phone2}</a></li>}
          {site.showContact && site.email && <li>ایمیل: <a href={`mailto:${site.email}`} className="hover:text-brand" dir="ltr">{site.email}</a></li>}
          {site.showContact && site.address && <li className="leading-7">{site.address}</li>}
          {site.showHours && site.workingHours && <li>ساعات کاری: {site.workingHours}</li>}
        </ul></div>
    ),
  ].filter(Boolean);

  const showSocial = site.showSocial && social.length > 0;
  const showBadges = site.showTrustBadges && badges.length > 0;

  return (
    <footer className="mt-16 border-t border-primary bg-primary/40">
      <div className="mx-auto max-w-[1440px] px-6 py-12">
        {columns.length > 0 && <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">{columns}</div>}

        {(showSocial || showBadges) && (
          <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-primary pt-8">
            {showSocial && (
              <div className="flex flex-wrap items-center gap-2">
                {social.map((l, i) => (
                  <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white px-4 py-2 text-sm text-navy shadow-sm transition hover:text-brand">{l.label}</a>
                ))}
              </div>
            )}
            {showBadges && (
              <div className="flex flex-wrap items-center gap-3">
                {badges.map((b, i) => {
                  const inner = b.imageUrl
                    ? <img src={b.imageUrl} alt={b.label} className="h-16 w-auto rounded-xl bg-white p-1.5" loading="lazy" />
                    : <span className="rounded-xl bg-white px-4 py-2 text-sm">{b.label}</span>;
                  return b.url ? <a key={i} href={b.url} target="_blank" rel="noopener noreferrer">{inner}</a> : <span key={i}>{inner}</span>;
                })}
              </div>
            )}
          </div>
        )}

        <p className="mt-10 text-center text-xs text-navy/60">{copyright}</p>
      </div>
    </footer>
  );
}
