import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { formatNumber } from '../../lib/format';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand';
const empty = {
  name: '', slug: '', sku: '', partNumber: '', categoryId: '', brandId: '', description: '', priceToman: '', discountPercent: '0',
  warranty: '', condition: 'New', isPublished: true, seoTitle: '', seoDescription: '', seoKeywords: '', images: '',
};

function Label({ children, hint }) {
  return <label className="mb-1 block text-xs text-gray-500">{children}{hint && <span className="text-gray-400"> — {hint}</span>}</label>;
}

export default function AdminProductForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { data: product, loading } = useApi(isNew ? null : `/admin/products/${id}`);
  const { data: categories } = useApi('/categories');
  const { data: brands } = useApi('/admin/brands');
  const [f, setF] = useState(empty);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  useEffect(() => {
    if (!product) return;
    setF({
      name: product.name, slug: product.slug, sku: product.sku, partNumber: product.partNumber ?? '',
      categoryId: String(product.categoryId), brandId: product.brandId ? String(product.brandId) : '',
      description: product.description ?? '', priceToman: String(Math.round(product.salePrice / 10)),
      discountPercent: String(product.discountPercent), warranty: product.warranty ?? '', condition: product.condition,
      isPublished: product.isPublished, seoTitle: product.seoTitle ?? '', seoDescription: product.seoDescription ?? '',
      seoKeywords: product.seoKeywords ?? '', images: (product.imageUrls ?? []).join('\n'),
    });
  }, [product]);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setSaved(false);
    const toman = Number(String(f.priceToman).replace(/[^\d]/g, ''));
    const urls = f.images.split('\n').map((x) => x.trim()).filter(Boolean);
    if (urls.some((u) => !/^(https?:\/\/|\/)/i.test(u))) return setError('آدرس تصاویر باید با http://، https:// یا / شروع شود.');
    const body = {
      name: f.name.trim(), slug: f.slug.trim(), sku: f.sku.trim(), partNumber: f.partNumber.trim() || null,
      categoryId: Number(f.categoryId), brandId: f.brandId ? Number(f.brandId) : null,
      description: f.description.trim() || null, salePrice: toman * 10, discountPercent: Number(f.discountPercent) || 0,
      warranty: f.warranty.trim() || null, condition: f.condition, isPublished: f.isPublished,
      seoTitle: f.seoTitle.trim() || null, seoDescription: f.seoDescription.trim() || null, seoKeywords: f.seoKeywords.trim() || null,
      imageUrls: urls,
    };
    setBusy(true);
    try {
      if (isNew) {
        const { data } = await api.post('/admin/products', body);
        navigate(`/admin/products/${data.id}`, { replace: true });
      } else {
        await api.put(`/admin/products/${id}`, body);
        setSaved(true);
      }
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  if (!isNew && loading) return <p className="py-10 text-center text-gray-400">در حال بارگذاری…</p>;

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Link to="/admin/products" className="text-xs text-gray-500 hover:text-brand">← همه محصولات</Link>
          <h1 className="text-2xl font-black">{isNew ? 'محصول جدید' : 'ویرایش محصول'}</h1></div>
        {!isNew && product && <span className="text-sm text-gray-500">موجودی فعلی: <b>{formatNumber(product.stockQuantity)}</b> (فقط با سند انبار تغییر می‌کند)</span>}
      </div>

      {error && <p className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-600">{error}</p>}
      {saved && <p className="rounded-2xl bg-green-50 px-5 py-3 text-sm text-green-700">ذخیره شد.</p>}

      <section className="grid gap-4 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)] md:grid-cols-2">
        <div className="md:col-span-2"><Label>نام محصول</Label><input required value={f.name} onChange={set('name')} className={field} /></div>
        <div><Label hint="یکتا">SKU / کد کالا</Label><input required value={f.sku} onChange={set('sku')} className={field} dir="ltr" /></div>
        <div><Label hint="یکتا؛ در آدرس صفحه استفاده می‌شود">اسلاگ</Label><input required value={f.slug} onChange={set('slug')} className={field} dir="ltr" placeholder="matte-lipstick-red" /></div>
        <div><Label>دسته‌بندی</Label>
          <select required value={f.categoryId} onChange={set('categoryId')} className={field}><option value="">انتخاب کنید</option>
            {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><Label>برند</Label>
          <select value={f.brandId} onChange={set('brandId')} className={field}><option value="">بدون برند</option>
            {Array.isArray(brands) && brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
        <div><Label>قیمت فروش (تومان)</Label><input required inputMode="numeric" value={f.priceToman} onChange={set('priceToman')} className={field} /></div>
        <div><Label>درصد تخفیف (۰ تا ۱۰۰)</Label><input type="number" min="0" max="100" value={f.discountPercent} onChange={set('discountPercent')} className={field} /></div>
        <div><Label>شماره/کد دوم (اختیاری)</Label><input value={f.partNumber} onChange={set('partNumber')} className={field} dir="ltr" /></div>
        <div><Label>ضمانت</Label><input value={f.warranty} onChange={set('warranty')} className={field} /></div>
        <div><Label>وضعیت کالا</Label>
          <select value={f.condition} onChange={set('condition')} className={field}><option value="New">نو</option><option value="Sealed">پلمپ</option><option value="Used">دست‌دوم</option></select></div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={f.isPublished} onChange={set('isPublished')} /> منتشر شود (در فروشگاه نمایش داده شود)</label>
        <div className="md:col-span-2"><Label>توضیحات</Label><textarea rows={5} value={f.description} onChange={set('description')} className={field} /></div>
        <div className="md:col-span-2"><Label hint="هر آدرس در یک خط؛ اولی تصویر اصلی است. آپلود فایل هنوز پیاده نشده">آدرس تصاویر</Label>
          <textarea rows={4} dir="ltr" value={f.images} onChange={set('images')} className={field} placeholder="https://…/image-1.jpg" /></div>
      </section>

      <section className="grid gap-4 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <h2 className="font-bold">سئو</h2>
        <div><Label>عنوان سئو</Label><input value={f.seoTitle} onChange={set('seoTitle')} className={field} /></div>
        <div><Label>توضیح متا</Label><textarea rows={2} value={f.seoDescription} onChange={set('seoDescription')} className={field} /></div>
        <div><Label>کلمات کلیدی (با ویرگول)</Label><input value={f.seoKeywords} onChange={set('seoKeywords')} className={field} /></div>
      </section>

      <button disabled={busy} className="rounded-2xl bg-brand px-10 py-3 font-bold text-white disabled:opacity-50">{busy ? 'در حال ذخیره…' : 'ذخیره'}</button>
    </form>
  );
}
