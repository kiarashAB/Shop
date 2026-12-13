import { useState } from 'react';
import api from '../../api/client';
import ImageUploader from '../../components/ImageUploader';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { formatNumber } from '../../lib/format';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const card = 'rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)]';
const blankCat = { name: '', slug: '', parentId: '', imageUrls: [], description: '', seoTitle: '', seoDescription: '', sortOrder: '0', isActive: true };
const blankBrand = { name: '', slug: '', logo: [] };

function CategoriesTab() {
  const [v, setV] = useState(0);
  const { data } = useApi('/admin/categories', { v });
  const [editing, setEditing] = useState(null);
  const [f, setF] = useState(blankCat);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const edit = (c) => {
    setEditing(c.id); setError('');
    setF({ name: c.name, slug: c.slug, parentId: c.parentId ? String(c.parentId) : '', imageUrls: c.imageUrl ? [c.imageUrl] : [], description: c.description ?? '',
      seoTitle: c.seoTitle ?? '', seoDescription: c.seoDescription ?? '', sortOrder: String(c.sortOrder), isActive: c.isActive });
  };
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    const body = { name: f.name, slug: f.slug, parentId: f.parentId ? Number(f.parentId) : null, imageUrl: f.imageUrls[0] ?? null,
      description: f.description || null, seoTitle: f.seoTitle || null, seoDescription: f.seoDescription || null, sortOrder: Number(f.sortOrder) || 0, isActive: f.isActive };
    try {
      if (editing === 'new') await api.post('/admin/categories', body); else await api.put(`/admin/categories/${editing}`, body);
      setEditing(null); setV((x) => x + 1);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <button onClick={() => { setEditing('new'); setF(blankCat); setError(''); }} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ دسته جدید</button>
      {editing !== null && (
        <form onSubmit={submit} className={`${card} grid gap-3 md:grid-cols-2`}>
          {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600 md:col-span-2">{error}</p>}
          <div><label className="mb-1 block text-xs text-gray-500">نام</label><input required value={f.name} onChange={set('name')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">اسلاگ (لاتین، یکتا)</label><input required dir="ltr" value={f.slug} onChange={set('slug')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">دستهٔ والد</label>
            <select value={f.parentId} onChange={set('parentId')} className={field}><option value="">بدون والد</option>
              {data?.filter((c) => c.id !== editing).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="mb-1 block text-xs text-gray-500">ترتیب نمایش</label><input type="number" value={f.sortOrder} onChange={set('sortOrder')} className={field} /></div>
          <div className="md:col-span-2"><label className="mb-1 block text-xs text-gray-500">تصویر</label><ImageUploader multiple={false} urls={f.imageUrls} onChange={(imageUrls) => setF((s) => ({ ...s, imageUrls }))} /></div>
          <div className="md:col-span-2"><label className="mb-1 block text-xs text-gray-500">توضیحات</label><textarea rows={2} value={f.description} onChange={set('description')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">عنوان سئو</label><input value={f.seoTitle} onChange={set('seoTitle')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">توضیح متا</label><input value={f.seoDescription} onChange={set('seoDescription')} className={field} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={set('isActive')} /> فعال (در فروشگاه نمایش داده شود)</label>
          <div className="flex gap-3 md:col-span-2">
            <button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ذخیره</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button>
          </div>
        </form>
      )}
      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr>{['نام', 'اسلاگ', 'والد', 'محصولات', 'وضعیت', ''].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>{data?.map((c) => (
            <tr key={c.id} className="border-t border-gray-100">
              <td className="px-4 py-3 font-medium">{c.name}</td><td className="px-4 py-3 text-gray-500" dir="ltr">{c.slug}</td>
              <td className="px-4 py-3 text-gray-500">{data.find((x) => x.id === c.parentId)?.name ?? '—'}</td>
              <td className="px-4 py-3">{formatNumber(c.productCount)}</td>
              <td className="px-4 py-3"><span className={`rounded-full px-3 py-1 text-xs ${c.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{c.isActive ? 'فعال' : 'غیرفعال'}</span></td>
              <td className="px-4 py-3 text-end"><button onClick={() => edit(c)} className="text-brand">ویرایش</button></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}

function BrandsTab() {
  const [v, setV] = useState(0);
  const { data } = useApi('/admin/brands/all', { v });
  const [editing, setEditing] = useState(null);
  const [f, setF] = useState(blankBrand);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    const body = { name: f.name, slug: f.slug, logoUrl: f.logo[0] ?? null };
    try {
      if (editing === 'new') await api.post('/admin/brands', body); else await api.put(`/admin/brands/${editing}`, body);
      setEditing(null); setV((x) => x + 1);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <button onClick={() => { setEditing('new'); setF(blankBrand); setError(''); }} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ برند جدید</button>
      {editing !== null && (
        <form onSubmit={submit} className={`${card} grid gap-3 md:grid-cols-2`}>
          {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600 md:col-span-2">{error}</p>}
          <div><label className="mb-1 block text-xs text-gray-500">نام برند</label><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">اسلاگ (لاتین، یکتا)</label><input required dir="ltr" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} className={field} /></div>
          <div className="md:col-span-2"><label className="mb-1 block text-xs text-gray-500">لوگو</label><ImageUploader multiple={false} urls={f.logo} onChange={(logo) => setF((s) => ({ ...s, logo }))} /></div>
          <div className="flex gap-3 md:col-span-2">
            <button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ذخیره</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button>
          </div>
        </form>
      )}
      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[500px] text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr>{['برند', 'اسلاگ', 'محصولات', ''].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>{data?.map((b) => (
            <tr key={b.id} className="border-t border-gray-100">
              <td className="px-4 py-3 font-medium">{b.name}</td><td className="px-4 py-3 text-gray-500" dir="ltr">{b.slug}</td><td className="px-4 py-3">{formatNumber(b.productCount)}</td>
              <td className="px-4 py-3 text-end"><button onClick={() => { setEditing(b.id); setError(''); setF({ name: b.name, slug: b.slug, logo: b.logoUrl ? [b.logoUrl] : [] }); }} className="text-brand">ویرایش</button></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminCategories() {
  const [tab, setTab] = useState('categories');
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">دسته‌ها و برندها</h1>
      <div className="inline-grid grid-cols-2 rounded-2xl bg-surface p-1 text-sm">
        {[['categories', 'دسته‌بندی‌ها'], ['brands', 'برندها']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-xl px-6 py-2 ${tab === k ? 'bg-white font-bold shadow-sm' : 'text-gray-500'}`}>{l}</button>))}
      </div>
      {tab === 'categories' ? <CategoriesTab /> : <BrandsTab />}
    </div>
  );
}
