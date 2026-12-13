import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import StatusBadge from '../../components/StatusBadge';
import useApi from '../../hooks/useApi';
import { formatNumber, formatToman } from '../../lib/format';
import { ORDER_STATUS, PAYMENT_STATE, formatDateTime } from '../../lib/labels';

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const search = params.get('search') || '';
  const page = Number(params.get('page') || 1);
  const [q, setQ] = useState(search);
  const { data, loading, error } = useApi('/admin/orders', { status: status || undefined, search: search || undefined, page, pageSize: 20 });

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">سفارش‌ها</h1>
      <div className="flex flex-wrap items-center gap-3">
        <form onSubmit={(e) => { e.preventDefault(); update({ search: q.trim() }); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="شماره سفارش، نام یا موبایل" className="w-64 rounded-xl border border-gray-200 px-4 py-2 text-sm outline-none focus:border-brand" />
          <button className="rounded-xl bg-navy px-4 py-2 text-sm text-white">جستجو</button>
        </form>
        <select value={status} onChange={(e) => update({ status: e.target.value })} className="rounded-xl border border-gray-200 px-3 py-2 text-sm">
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>{['شماره', 'تاریخ', 'گیرنده', 'مبلغ', 'پرداخت', 'وضعیت'].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="py-10 text-center text-gray-400">در حال بارگذاری…</td></tr>}
            {error && <tr><td colSpan={6} className="py-10 text-center text-red-600">دریافت سفارش‌ها ممکن نشد.</td></tr>}
            {data?.items.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-gray-400">سفارشی پیدا نشد.</td></tr>}
            {data?.items.map((o) => (
              <tr key={o.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3"><Link to={`/admin/orders/${o.id}`} className="font-bold text-brand">{o.number}</Link></td>
                <td className="px-4 py-3 text-gray-500">{formatDateTime(o.createdAt)}</td>
                <td className="px-4 py-3">{o.recipientName}<div className="text-xs text-gray-400">{o.phone} · {formatNumber(o.itemCount)} کالا</div></td>
                <td className="px-4 py-3">{formatToman(o.total)}</td>
                <td className="px-4 py-3 text-gray-600">{PAYMENT_STATE[o.paymentState]}</td>
                <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} className="rounded-xl border px-4 py-2 disabled:opacity-40">قبلی</button>
          <span>{formatNumber(page)} از {formatNumber(pages)}</span>
          <button disabled={page >= pages} onClick={() => update({ page: String(page + 1) })} className="rounded-xl border px-4 py-2 disabled:opacity-40">بعدی</button>
        </div>
      )}
    </div>
  );
}
