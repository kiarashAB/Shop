import { useState } from 'react';
import api from '../../api/client';
import ImageUploader from '../../components/ImageUploader';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const card = 'rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)]';
const PLACEMENT = { Hero: 'اسلایدر اصلی', Promo: 'کارت‌های تبلیغاتی' };
const blank = { placement: 'Hero', title: '', subtitle: '', discountLabel: '', buttonText: '', imageUrls: [], linkUrl: '', sortOrder: '0', isActive: true };

export default function AdminBanners() {
  const [v, setV] = useState(0);
  const { data, loading, error: loadError } = useApi('/admin/banners', { v });
  const [editing, setEditing] = useState(null);
  const [f, setF] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const edit = (b) => {
    setEditing(b.id); setError('');
    setF({ placement: b.placement, title: b.title, subtitle: b.subtitle ?? '', discountLabel: b.discountLabel ?? '', buttonText: b.buttonText ?? '',
      imageUrls: b.imageUrl ? [b.imageUrl] : [], linkUrl: b.linkUrl ?? '', sortOrder: String(b.sortOrder), isActive: b.isActive });
  };
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!f.imageUrls[0]) { setError('تصویر بنر را آپلود کنید.'); return; }
    setBusy(true);
    const body = { placement: f.placement, title: f.title, subtitle: f.subtitle || null, discountLabel: f.discountLabel || null, buttonText: f.buttonText || null,
      imageUrl: f.imageUrls[0], linkUrl: f.linkUrl || null, sortOrder: Number(f.sortOrder) || 0, isActive: f.isActive };
    try {
      if (editing === 'new') await api.post('/admin/banners', body); else await api.put(`/admin/banners/${editing}`, body);
      setEditing(null); setV((x) => x + 1);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  const remove = async (b) => {
    if (!window.confirm(`بنر «${b.title}» حذف شود؟`)) return;
    try { await api.delete(`/admin/banners/${b.id}`); setV((x) => x + 1); } catch (err) { setError(errMsg(err)); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">بنرها</h1>
        <button onClick={() => { setEditing('new'); setF(blank); setError(''); }} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ بنر جدید</button>
      </div>
      {editing !== null && (
        <form onSubmit={submit} className={`${card} grid gap-3 md:grid-cols-2`}>
          {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600 md:col-span-2">{error}</p>}
          <div><label className="mb-1 block text-xs text-gray-500">محل نمایش</label>
            <select value={f.placement} onChange={set('placement')} className={field}>{Object.entries(PLACEMENT).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label className="mb-1 block text-xs text-gray-500">ترتیب نمایش</label><input type="number" value={f.sortOrder} onChange={set('sortOrder')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">عنوان</label><input required value={f.title} onChange={set('title')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">زیرعنوان</label><input value={f.subtitle} onChange={set('subtitle')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">برچسب تخفیف (مثلاً ۲۰٪)</label><input value={f.discountLabel} onChange={set('discountLabel')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">متن دکمه</label><input value={f.buttonText} onChange={set('buttonText')} className={field} /></div>
          <div className="md:col-span-2"><label className="mb-1 block text-xs text-gray-500">لینک (مثلاً /shop?discounted=true)</label><input dir="ltr" value={f.linkUrl} onChange={set('linkUrl')} className={field} /></div>
          <div className="md:col-span-2"><label className="mb-1 block text-xs text-gray-500">تصویر</label><ImageUploader multiple={false} urls={f.imageUrls} onChange={(imageUrls) => setF((s) => ({ ...s, imageUrls }))} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={set('isActive')} /> فعال</label>
          <div className="flex gap-3 md:col-span-2">
            <button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ذخیره</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button>
          </div>
        </form>
      )}
      {editing === null && error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
      {loading && <p className="text-gray-400">در حال بارگذاری…</p>}
      {loadError && <p className="text-red-600">دریافت بنرها ممکن نشد.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.map((b) => (
          <div key={b.id} className={`${card} flex gap-4 p-4`}>
            <img src={b.imageUrl} alt="" className="h-24 w-24 rounded-2xl bg-gray-100 object-cover" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold">{b.title}</div>
              <div className="text-xs text-gray-500">{PLACEMENT[b.placement]} · ترتیب {b.sortOrder}</div>
              <span className={`mt-1 inline-block rounded-full px-3 py-0.5 text-xs ${b.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{b.isActive ? 'فعال' : 'غیرفعال'}</span>
              <div className="mt-2 flex gap-4 text-sm"><button onClick={() => edit(b)} className="text-brand">ویرایش</button><button onClick={() => remove(b)} className="text-red-600">حذف</button></div>
            </div>
          </div>
        ))}
        {data?.length === 0 && <p className="text-gray-400">هنوز بنری ثبت نشده است.</p>}
      </div>
    </div>
  );
}
