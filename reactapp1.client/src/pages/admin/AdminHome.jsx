import { useEffect, useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const KEY_LABEL = {
  stories: 'نوار تازه‌ها', hero: 'اسلایدر اصلی (بنرها)', promo: 'کارت‌های تبلیغاتی (بنرها)', categories: 'دسته‌بندی‌ها',
  bestsellers: 'پرفروش‌ترین‌ها', newest: 'جدیدترین‌ها', discounted: 'تخفیف‌دارها', featured: 'محصولات پیشنهادی (انتخابی)', consult: 'فرم درخواست مشاوره', brands: 'برندها', faq: 'سؤالات متداول',
};
const HAS_LIMIT = ['stories', 'bestsellers', 'newest', 'discounted'];

export default function AdminHome() {
  const { data, loading, error: loadError } = useApi('/admin/home-sections');
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const { data: products, error: prodError } = useApi(open !== null && rows?.find((r) => r.id === open)?.key === 'featured' ? '/admin/products' : null, {});

  useEffect(() => { if (data) setRows(data.map((s) => ({ ...s, description: s.description ?? '', accent: s.accent ?? '' }))); }, [data]);

  const patch = (id, p) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const move = (i, d) => setRows((rs) => { const a = [...rs]; const j = i + d; if (j < 0 || j >= a.length) return rs; [a[i], a[j]] = [a[j], a[i]]; return a; });

  const save = async () => {
    setBusy(true); setMsg({ type: '', text: '' });
    try {
      const body = rows.map((r) => ({ id: r.id, title: r.title, accent: r.accent || null, description: r.description || null, isActive: r.isActive, limit: Number(r.limit) || 8, productIds: r.productIds ?? [] }));
      const { data: saved } = await api.put('/admin/home-sections', body);
      setRows(saved.map((s) => ({ ...s, description: s.description ?? '', accent: s.accent ?? '' })));
      setMsg({ type: 'ok', text: 'تغییرات ذخیره شد و در صفحهٔ اصلی اعمال می‌شود.' });
    } catch (err) { setMsg({ type: 'err', text: errMsg(err) }); } finally { setBusy(false); }
  };

  const filtered = (products ?? []).filter((p) => !q.trim() || p.name.includes(q.trim()) || (p.sku ?? '').includes(q.trim())).slice(0, 30);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">بخش‌های صفحهٔ اصلی</h1>
        <button onClick={save} disabled={busy || !rows} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? 'در حال ذخیره…' : 'ذخیره تغییرات'}</button>
      </div>
      <p className="text-sm text-gray-500">با دکمه‌های ↑ و ↓ ترتیب نمایش را تغییر دهید و بخش‌ها را فعال یا غیرفعال کنید. تصاویر بنرها از منوی «بنرها» مدیریت می‌شود.</p>
      {msg.text && <p className={`rounded-xl px-4 py-2 text-sm ${msg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg.text}</p>}
      {loading && <p className="text-gray-400">در حال بارگذاری…</p>}
      {loadError && <p className="text-red-600">دریافت بخش‌ها ممکن نشد.</p>}
      <div className="space-y-3">
        {rows?.map((r, i) => (
          <div key={r.id} className="rounded-3xl bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-col"><button onClick={() => move(i, -1)} disabled={i === 0} aria-label="بالا" className="px-2 text-gray-500 disabled:opacity-20">↑</button><button onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="پایین" className="px-2 text-gray-500 disabled:opacity-20">↓</button></div>
              <div className="min-w-0 flex-1"><div className="font-bold">{KEY_LABEL[r.key] ?? r.key}</div><div className="truncate text-xs text-gray-500">{r.title}{r.accent ? ` ${r.accent}` : ''}</div></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.isActive} onChange={(e) => patch(r.id, { isActive: e.target.checked })} /> فعال</label>
              <button onClick={() => setOpen(open === r.id ? null : r.id)} className="text-sm text-brand">{open === r.id ? 'بستن' : 'ویرایش'}</button>
            </div>
            {open === r.id && (
              <div className="mt-4 grid gap-3 border-t border-gray-100 pt-4 md:grid-cols-2">
                <div><label className="mb-1 block text-xs text-gray-500">عنوان</label><input value={r.title} onChange={(e) => patch(r.id, { title: e.target.value })} className={field} /></div>
                <div><label className="mb-1 block text-xs text-gray-500">بخش رنگی عنوان (اختیاری)</label><input value={r.accent} onChange={(e) => patch(r.id, { accent: e.target.value })} className={field} /></div>
                <div className="md:col-span-2"><label className="mb-1 block text-xs text-gray-500">توضیحات (اختیاری)</label><input value={r.description} onChange={(e) => patch(r.id, { description: e.target.value })} className={field} /></div>
                {(HAS_LIMIT.includes(r.key)) && <div><label className="mb-1 block text-xs text-gray-500">تعداد نمایش</label><input type="number" min={1} max={24} value={r.limit} onChange={(e) => patch(r.id, { limit: e.target.value })} className={field} /></div>}
                {r.key === 'featured' && (
                  <div className="md:col-span-2 space-y-3">
                    <div className="text-xs text-gray-500">محصولات انتخاب‌شده ({(r.productIds ?? []).length.toLocaleString('fa-IR')} از ۲۴)</div>
                    <div className="flex flex-wrap gap-2">
                      {(r.productIds ?? []).map((id) => (
                        <span key={id} className="flex items-center gap-2 rounded-full bg-primary px-3 py-1 text-xs">
                          {products?.find((p) => p.id === id)?.name ?? `#${id}`}
                          <button onClick={() => patch(r.id, { productIds: r.productIds.filter((x) => x !== id) })} aria-label="حذف">×</button>
                        </span>
                      ))}
                    </div>
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی محصول برای افزودن…" className={field} />
                    {prodError && <p className="text-sm text-red-600">دریافت فهرست محصولات برای این نقش مجاز نیست.</p>}
                    <div className="max-h-56 overflow-auto rounded-xl border border-gray-100">
                      {filtered.map((p) => {
                        const on = (r.productIds ?? []).includes(p.id);
                        return (
                          <button key={p.id} disabled={on || (r.productIds ?? []).length >= 24} onClick={() => patch(r.id, { productIds: [...(r.productIds ?? []), p.id] })}
                            className="flex w-full items-center justify-between px-4 py-2 text-start text-sm hover:bg-gray-50 disabled:opacity-40">
                            <span>{p.name}</span><span className="text-xs text-gray-400">{on ? 'انتخاب شده' : '+ افزودن'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
