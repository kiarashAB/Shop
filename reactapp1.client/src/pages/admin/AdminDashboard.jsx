import { Link } from 'react-router-dom';
import StatusBadge from '../../components/StatusBadge';
import useApi from '../../hooks/useApi';
import { formatNumber, formatToman } from '../../lib/format';
import { ORDER_STATUS, formatDateTime } from '../../lib/labels';

const card = 'rounded-3xl bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,.06)]';

export default function AdminDashboard() {
  const { data: s, loading, error } = useApi('/admin/stats');
  if (loading) return <p className="py-10 text-center text-gray-400">در حال بارگذاری…</p>;
  if (error || !s) return <p className="py-10 text-center text-red-600">دریافت آمار ممکن نشد.</p>;

  const tiles = [
    ['سفارش‌های امروز', formatNumber(s.todayOrders)],
    ['فروش (بدون لغو شده)', formatToman(s.sales)],
    ['دریافت‌شده', formatToman(s.paid)],
    ['محصولات', formatNumber(s.products)],
    ['مشتریان', formatNumber(s.customers)],
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">پیشخوان</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {tiles.map(([k, v]) => <div key={k} className={card}><div className="text-xs text-gray-500">{k}</div><div className="mt-2 text-lg font-black">{v}</div></div>)}
      </div>

      <div className={card}>
        <h2 className="mb-3 font-bold">وضعیت سفارش‌ها</h2>
        <div className="flex flex-wrap gap-3">
          {Object.entries(ORDER_STATUS).map(([k, v]) => (
            <Link key={k} to={`/admin/orders?status=${k}`} className={`rounded-2xl px-4 py-3 text-sm ${v.cls}`}>{v.label}: <b>{formatNumber(s.orders[k] ?? 0)}</b></Link>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={card}>
          <h2 className="mb-3 font-bold">آخرین سفارش‌ها</h2>
          {s.recent.length === 0 ? <p className="text-sm text-gray-400">سفارشی ثبت نشده است.</p> : (
            <ul className="divide-y divide-gray-100 text-sm">
              {s.recent.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link to={`/admin/orders/${o.id}`} className="hover:text-brand">{o.number} · {o.recipientName}<div className="text-xs text-gray-400">{formatDateTime(o.createdAt)}</div></Link>
                  <div className="text-end"><div>{formatToman(o.total)}</div><StatusBadge status={o.status} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={card}>
          <h2 className="mb-3 font-bold">موجودی کم (≤ {formatNumber(s.lowStockThreshold)})</h2>
          {s.lowStock.length === 0 ? <p className="text-sm text-gray-400">کالای کم‌موجودی نداریم.</p> : (
            <ul className="divide-y divide-gray-100 text-sm">
              {s.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5">
                  <Link to={`/admin/products/${p.id}`} className="hover:text-brand">{p.name}<div className="text-xs text-gray-400">{p.sku}</div></Link>
                  <span className={p.stockQuantity === 0 ? 'text-red-600' : 'text-amber-600'}>{formatNumber(p.stockQuantity)} عدد</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
