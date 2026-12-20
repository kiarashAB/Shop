import { useEffect, useState } from 'react';
import api from '../../api/client';
import Footer from '../../components/Footer';
import ImageUploader from '../../components/ImageUploader';
import { useSite } from '../../context/SiteContext';
import { errMsg } from '../../lib/errors';
import { brandFrom, isHex } from '../../lib/theme';

const field = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand';
const card = 'rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)]';
const Label = ({ children }) => <label className="mb-1 block text-xs text-gray-500">{children}</label>;

function LinkEditor({ items, onChange, labelHint, urlHint, max = 12 }) {
  const set = (i, k, v) => onChange(items.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
          <input value={it.label} onChange={(e) => set(i, 'label', e.target.value)} placeholder={labelHint} className={field} />
          <input value={it.url} onChange={(e) => set(i, 'url', e.target.value)} placeholder={urlHint} dir="ltr" className={field} />
          <button type="button" onClick={() => onChange(items.filter((_, n) => n !== i))} className="text-sm text-red-500">حذف</button>
        </div>
      ))}
      {items.length < max && <button type="button" onClick={() => onChange([...items, { label: '', url: '' }])} className="text-sm text-brand">+ افزودن</button>}
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <input type="color" value={isHex(value) ? value : '#ffffff'} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded-lg border border-gray-200 bg-white p-1" />
        <input value={value} onChange={(e) => onChange(e.target.value)} dir="ltr" className={field} maxLength={7} />
      </div>
    </div>
  );
}

const TOGGLES = [['showAbout', 'معرفی مجموعه'], ['showQuickLinks', 'دسترسی سریع'], ['showCategories', 'دسته‌بندی‌ها'], ['showContact', 'اطلاعات تماس'],
  ['showHours', 'ساعات کاری'], ['showSocial', 'شبکه‌های اجتماعی'], ['showTrustBadges', 'نمادها و مجوزها']];

export default function AdminSettings() {
  const { site, reload } = useSite() ?? {};
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (site && !f) setF(structuredClone(site)); }, [site, f]);
  if (!f) return <p className="py-10 text-center text-gray-400">در حال بارگذاری…</p>;

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setVal = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const one = (k) => ({ urls: f[k] ? [f[k]] : [], onChange: (u) => setF((s) => ({ ...s, [k]: u[0] ?? null })) });

  const save = async (e) => {
    e.preventDefault(); setMsg({ type: '', text: '' }); setBusy(true);
    try {
      const { data } = await api.put('/admin/site-settings', f);
      setF(structuredClone(data)); await reload();
      setMsg({ type: 'ok', text: 'تنظیمات ذخیره شد و روی سایت اعمال شد.' });
    } catch (err) { setMsg({ type: 'err', text: errMsg(err) }); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (!window.confirm('همهٔ تنظیمات سایت به حالت پیش‌فرض برگردد؟ اطلاعات تماس و لینک‌ها پاک می‌شوند.')) return;
    setBusy(true); setMsg({ type: '', text: '' });
    try {
      const { data } = await api.post('/admin/site-settings/reset');
      setF(structuredClone(data)); await reload();
      setMsg({ type: 'ok', text: 'تنظیمات به حالت پیش‌فرض برگشت.' });
    } catch (err) { setMsg({ type: 'err', text: errMsg(err) }); } finally { setBusy(false); }
  };

  const previewBrand = isHex(f.primaryColor) ? brandFrom(f.primaryColor) : '#999';

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">تنظیمات سایت</h1>
        <div className="flex gap-3">
          <button type="button" disabled={busy} onClick={reset} className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm disabled:opacity-50">بازگشت به پیش‌فرض</button>
          <button disabled={busy} className="rounded-xl bg-brand px-8 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? 'در حال ذخیره…' : 'ذخیره'}</button>
        </div>
      </div>
      {msg.text && <p className={`rounded-2xl px-5 py-3 text-sm ${msg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg.text}</p>}

      <section className={`${card} grid gap-4 md:grid-cols-2`}>
        <h2 className="font-bold md:col-span-2">اطلاعات عمومی</h2>
        <div><Label>نام سایت</Label><input required value={f.siteName} onChange={set('siteName')} className={field} /></div>
        <div><Label>عنوان سایت (تب مرورگر و گوگل)</Label><input required value={f.siteTitle} onChange={set('siteTitle')} className={field} /></div>
        <div className="md:col-span-2"><Label>توضیحات کوتاه سایت</Label><textarea rows={2} value={f.siteDescription ?? ''} onChange={set('siteDescription')} className={field} /></div>
        <div><Label>لوگوی اصلی</Label><ImageUploader multiple={false} {...one('logoUrl')} /></div>
        <div><Label>لوگوی نسخه تیره (اختیاری)</Label><ImageUploader multiple={false} {...one('logoDarkUrl')} /></div>
        <div><Label>فاوآیکون</Label><ImageUploader multiple={false} {...one('faviconUrl')} /></div>
        <div className="hidden md:block" />
        <div><Label>شماره تماس اصلی</Label><input value={f.phone ?? ''} onChange={set('phone')} dir="ltr" className={field} /></div>
        <div><Label>شماره تماس دوم</Label><input value={f.phone2 ?? ''} onChange={set('phone2')} dir="ltr" className={field} /></div>
        <div><Label>ایمیل</Label><input type="email" value={f.email ?? ''} onChange={set('email')} dir="ltr" className={field} /></div>
        <div><Label>ساعات کاری</Label><input value={f.workingHours ?? ''} onChange={set('workingHours')} placeholder="شنبه تا پنج‌شنبه ۹ تا ۲۱" className={field} /></div>
        <div className="md:col-span-2"><Label>آدرس مجموعه</Label><textarea rows={2} value={f.address ?? ''} onChange={set('address')} className={field} /></div>
        <p className="text-xs text-gray-400 md:col-span-2">فقط اطلاعات واقعی را وارد کنید؛ مواردی که خالی بمانند در فوتر نمایش داده نمی‌شوند.</p>
      </section>

      <section className={`${card} space-y-5`}>
        <h2 className="font-bold">فوتر</h2>
        <div><Label>متن معرفی مجموعه</Label><textarea rows={3} value={f.footerAbout ?? ''} onChange={set('footerAbout')} className={field} /></div>
        <div><Label>لینک‌های دسترسی سریع (آدرس داخلی مثل /shop یا کامل با https://)</Label>
          <LinkEditor items={f.footerLinks} onChange={setVal('footerLinks')} labelHint="عنوان" urlHint="/shop" /></div>
        <div><Label>شبکه‌های اجتماعی (فقط https://)</Label>
          <LinkEditor items={f.socialLinks} onChange={setVal('socialLinks')} labelHint="اینستاگرام" urlHint="https://instagram.com/…" /></div>
        <div><Label>نمادها و مجوزها (فقط در صورت داشتن نماد واقعی، مثل اینماد)</Label>
          <div className="space-y-3">
            {f.trustBadges.map((b, i) => (
              <div key={i} className="grid gap-2 rounded-2xl border border-gray-100 p-3 md:grid-cols-[1fr_1.2fr_auto]">
                <input value={b.label} onChange={(e) => setF((s) => ({ ...s, trustBadges: s.trustBadges.map((x, n) => (n === i ? { ...x, label: e.target.value } : x)) }))} placeholder="عنوان نماد" className={field} />
                <input value={b.url ?? ''} onChange={(e) => setF((s) => ({ ...s, trustBadges: s.trustBadges.map((x, n) => (n === i ? { ...x, url: e.target.value } : x)) }))} placeholder="لینک تأیید نماد" dir="ltr" className={field} />
                <button type="button" onClick={() => setF((s) => ({ ...s, trustBadges: s.trustBadges.filter((_, n) => n !== i) }))} className="text-sm text-red-500">حذف</button>
                <div className="md:col-span-3"><ImageUploader multiple={false} urls={b.imageUrl ? [b.imageUrl] : []}
                  onChange={(u) => setF((s) => ({ ...s, trustBadges: s.trustBadges.map((x, n) => (n === i ? { ...x, imageUrl: u[0] ?? null } : x)) }))} /></div>
              </div>
            ))}
            {f.trustBadges.length < 8 && <button type="button" onClick={() => setF((s) => ({ ...s, trustBadges: [...s.trustBadges, { label: '', imageUrl: null, url: '' }] }))} className="text-sm text-brand">+ افزودن نماد</button>}
          </div>
        </div>
        <div><Label>متن کپی‌رایت ({'{year}'} با سال جاری جایگزین می‌شود)</Label><input required value={f.copyright} onChange={set('copyright')} className={field} /></div>
        <div>
          <Label>بخش‌هایی که در فوتر نمایش داده شوند</Label>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {TOGGLES.map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={f[k]} onChange={set(k)} /> {l}</label>)}
          </div>
        </div>
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className="font-bold">رنگ‌بندی</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <ColorField label="رنگ اصلی (هدر، فوتر، پس‌زمینه‌ها)" value={f.primaryColor} onChange={setVal('primaryColor')} />
          <ColorField label="رنگ ثانویه (پس‌زمینه صفحه)" value={f.secondaryColor} onChange={setVal('secondaryColor')} />
          <ColorField label="رنگ تأکیدی (کادرها و برچسب‌ها)" value={f.accentColor} onChange={setVal('accentColor')} />
        </div>
        <p className="text-xs text-gray-400">رنگ دکمه‌ها و لینک‌ها خودکار از رنگ اصلی ساخته می‌شود (همان رنگ‌مایه، تیره‌تر) تا متن روی آن‌ها خوانا بماند.</p>
        <div className="overflow-hidden rounded-2xl border border-gray-200" style={{ background: isHex(f.secondaryColor) ? f.secondaryColor : '#fff' }}>
          <div className="px-5 py-3 text-sm" style={{ background: isHex(f.primaryColor) ? f.primaryColor : '#eee' }}>هدر (رنگ اصلی)</div>
          <div className="flex flex-wrap items-center gap-3 p-5">
            <button type="button" className="rounded-xl px-5 py-2 text-sm text-white" style={{ background: previewBrand }}>دکمه اصلی</button>
            <span className="rounded-full px-3 py-1 text-xs" style={{ background: isHex(f.accentColor) ? f.accentColor : '#eee' }}>برچسب</span>
            <span className="rounded-xl bg-white px-4 py-2 text-sm shadow-sm">کارت محصول</span>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-bold">پیش‌نمایش فوتر (قبل از ذخیره)</h2>
        <div className="overflow-hidden rounded-3xl border border-gray-200" style={{
          '--color-primary': isHex(f.primaryColor) ? f.primaryColor : undefined, '--color-brand': previewBrand,
        }}>
          <Footer preview={f} />
        </div>
      </section>
    </form>
  );
}
