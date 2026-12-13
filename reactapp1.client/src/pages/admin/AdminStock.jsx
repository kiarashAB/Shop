import { useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { formatNumber, formatToman } from '../../lib/format';
import { formatDateTime } from '../../lib/labels';
import { can } from '../../lib/roles';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const REASON = { Purchase: 'خرید', PurchaseReversal: 'برگشت خرید', Sale: 'فروش', InternalUse: 'مصرف داخلی', Damage: 'خرابی', Waste: 'ضایعات', Return: 'مرجوعی', Adjustment: 'اصلاح' };

export default function AdminStock() {
  const { user } = useAuth();
  const [v, setV] = useState(0);
  const { data: products } = useApi('/admin/products', { v });
  const { data: warehouses } = useApi('/warehouses');
  const [pid, setPid] = useState('');
  const { data: kardex, loading } = useApi(pid ? `/inventory/products/${pid}/kardex` : null, { v });
  const [f, setF] = useState({ warehouseId: '', quantity: '1', reason: 'Damage', note: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const canIssue = can(user, 'stock');

  const issue = async (e) => {
    e.preventDefault(); setMsg({ type: '', text: '' }); setBusy(true);
    try {
      await api.post('/inventory/issue', { productId: Number(pid), warehouseId: Number(f.warehouseId), quantity: Number(f.quantity), reason: f.reason, note: f.note || null, date: null });
      setMsg({ type: 'ok', text: 'خروج از انبار ثبت شد.' }); setV((x) => x + 1);
    } catch (err) { setMsg({ type: 'err', text: errMsg(err) }); } finally { setBusy(false); }
  };

  const product = Array.isArray(products) ? products.find((p) => String(p.id) === pid) : null;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">موجودی و کاردکس</h1>
      <div className="max-w-xl"><label className="mb-1 block text-xs text-gray-500">کالا</label>
        <select value={pid} onChange={(e) => { setPid(e.target.value); setMsg({ type: '', text: '' }); }} className={field}><option value="">انتخاب کالا…</option>
          {Array.isArray(products) && products.map((p) => <option key={p.id} value={p.id}>{p.name} — موجودی {p.stockQuantity}</option>)}</select></div>

      {product && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,.06)]"><div className="text-xs text-gray-500">موجودی</div><div className="mt-1 text-xl font-black">{formatNumber(product.stockQuantity)}</div></div>
            <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,.06)]"><div className="text-xs text-gray-500">میانگین بهای تمام‌شده</div><div className="mt-1 text-xl font-black">{formatToman(product.averageCost)}</div></div>
            <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,.06)]"><div className="text-xs text-gray-500">قیمت فروش</div><div className="mt-1 text-xl font-black">{formatToman(product.salePrice)}</div></div>
          </div>

          {canIssue && (
            <form onSubmit={issue} className="grid gap-3 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)] md:grid-cols-5">
              <h2 className="font-bold md:col-span-5">خروج از انبار (مصرف داخلی، خرابی، ضایعات)</h2>
              {msg.text && <p className={`rounded-xl px-4 py-2 text-sm md:col-span-5 ${msg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg.text}</p>}
              <div><label className="mb-1 block text-xs text-gray-500">انبار</label>
                <select required value={f.warehouseId} onChange={(e) => setF({ ...f, warehouseId: e.target.value })} className={field}><option value="">انتخاب</option>{Array.isArray(warehouses) && warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div><label className="mb-1 block text-xs text-gray-500">تعداد</label><input required type="number" min="1" value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} className={field} /></div>
              <div><label className="mb-1 block text-xs text-gray-500">علت</label>
                <select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} className={field}>{['InternalUse', 'Damage', 'Waste'].map((r) => <option key={r} value={r}>{REASON[r]}</option>)}</select></div>
              <div><label className="mb-1 block text-xs text-gray-500">یادداشت</label><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={field} /></div>
              <div className="flex items-end"><button disabled={busy} className="rounded-xl bg-brand px-6 py-2 text-sm font-bold text-white disabled:opacity-50">ثبت خروج</button></div>
            </form>
          )}

          <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-gray-50 text-gray-500"><tr>{['تاریخ', 'علت', 'تعداد', 'مانده', 'انبار', 'سند', 'کاربر'].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {loading && <tr><td colSpan={7} className="py-10 text-center text-gray-400">در حال بارگذاری…</td></tr>}
                {kardex?.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-gray-400">گردشی ثبت نشده است.</td></tr>}
                {kardex?.slice().reverse().map((t) => (
                  <tr key={t.id} className="border-t border-gray-100">
                    <td className="px-4 py-3 text-gray-500">{formatDateTime(t.occurredAt)}</td><td className="px-4 py-3">{REASON[t.reason] ?? t.reason}</td>
                    <td className={`px-4 py-3 ${t.quantityChange < 0 ? 'text-red-600' : 'text-green-700'}`} dir="ltr">{t.quantityChange > 0 ? '+' : ''}{formatNumber(t.quantityChange)}</td>
                    <td className="px-4 py-3">{formatNumber(t.balanceAfter)}</td><td className="px-4 py-3 text-gray-500">{t.warehouse}</td>
                    <td className="px-4 py-3 text-gray-500">{t.documentNumber}</td><td className="px-4 py-3 text-gray-500">{t.by}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
