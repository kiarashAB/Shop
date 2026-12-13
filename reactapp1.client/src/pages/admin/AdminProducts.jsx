import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { formatNumber, formatToman } from '../../lib/format';
import { can } from '../../lib/roles';

export default function AdminProducts() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, error } = useApi('/admin/products', { search: search || undefined });
  const canEdit = can(user, 'catalogEdit');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">محصولات</h1>
        {canEdit && <Link to="/admin/products/new" className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ محصول جدید</Link>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="نام، SKU یا کد کالا" className="w-72 rounded-xl border border-gray-200 px-4 py-2 text-sm outline-none focus:border-brand" />
        <button className="rounded-xl bg-navy px-4 py-2 text-sm text-white">جستجو</button>
      </form>
      <p className="text-xs text-gray-400">موجودی از اینجا تغییر نمی‌کند؛ فقط با اسناد انبار (رسید خرید و …) تغییر می‌کند.</p>

      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>{['نام', 'SKU', 'دسته', 'قیمت فروش', 'موجودی', 'وضعیت', ''].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="py-10 text-center text-gray-400">در حال بارگذاری…</td></tr>}
            {error && <tr><td colSpan={7} className="py-10 text-center text-red-600">دریافت محصولات ممکن نشد.</td></tr>}
            {data?.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-gray-400">محصولی پیدا نشد.</td></tr>}
            {data?.map((p) => (
              <tr key={p.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3 text-gray-500">{p.sku}</td>
                <td className="px-4 py-3 text-gray-500">{p.category}</td>
                <td className="px-4 py-3">{formatToman(p.salePrice)}</td>
                <td className={`px-4 py-3 ${p.stockQuantity === 0 ? 'text-red-600' : ''}`}>{formatNumber(p.stockQuantity)}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-3 py-1 text-xs ${p.isPublished ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{p.isPublished ? 'منتشر شده' : 'پیش‌نویس'}</span></td>
                <td className="px-4 py-3 text-end">{canEdit && <Link to={`/admin/products/${p.id}`} className="text-brand">ویرایش</Link>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
