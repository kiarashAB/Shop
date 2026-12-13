import { Fragment, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { formatNumber, formatToman } from '../../lib/format';
import { formatDate } from '../../lib/labels';
import { can } from '../../lib/roles';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const STATUS = { Draft: ['پیش‌نویس', 'bg-amber-50 text-amber-700'], Confirmed: ['تأیید شده', 'bg-green-50 text-green-700'], Reversed: ['برگشت‌خورده', 'bg-gray-100 text-gray-600'] };
const Badge = ({ s }) => <span className={`rounded-full px-3 py-1 text-xs ${STATUS[s]?.[1]}`}>{STATUS[s]?.[0] ?? s}</span>;
const num = (v) => Number(String(v).replace(/[^\d]/g, '')) || 0;

function Detail({ id, onChanged }) {
  const { user } = useAuth();
  const [v, setV] = useState(0);
  const { data: r } = useApi(`/purchases/${id}`, { v });
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (!r) return <p className="p-4 text-sm text-gray-400">در حال بارگذاری…</p>;
  const run = async (fn) => { setBusy(true); setMsg(''); try { await fn(); setV((x) => x + 1); onChanged(); } catch (e) { setMsg(errMsg(e)); } finally { setBusy(false); } };

  return (
    <div className="space-y-3 p-4 text-sm">
      <table className="w-full"><thead className="text-gray-500"><tr>{['کالا', 'تعداد', 'قیمت واحد', 'تخفیف', 'جمع'].map((h) => <th key={h} className="py-1 text-start font-medium">{h}</th>)}</tr></thead>
        <tbody>{r.items.map((i, k) => <tr key={k} className="border-t border-gray-100"><td className="py-1">{i.productName}</td><td>{formatNumber(i.quantity)}</td><td>{formatToman(i.unitCost)}</td><td>{formatToman(i.discountAmount)}</td><td>{formatToman(i.lineTotal)}</td></tr>)}</tbody></table>
      {r.notes && <p className="text-gray-500">یادداشت: {r.notes}</p>}
      {msg && <p className="rounded-xl bg-red-50 px-4 py-2 text-red-600">{msg}</p>}
      {r.status === 'Draft' && <button disabled={busy} onClick={() => run(() => api.post(`/purchases/${id}/confirm`))} className="rounded-xl bg-navy px-5 py-2 text-white disabled:opacity-50">تأیید و ورود به انبار</button>}
      {r.status === 'Confirmed' && can(user, 'finance') && (
        <form onSubmit={(e) => { e.preventDefault(); if (window.confirm('این رسید برگشت داده شود؟')) run(() => api.post(`/purchases/${id}/reverse`, { reason })); }} className="flex flex-wrap items-end gap-3">
          <div className="min-w-60 flex-1"><label className="mb-1 block text-xs text-gray-500">دلیل برگشت</label><input required value={reason} onChange={(e) => setReason(e.target.value)} className={field} /></div>
          <button disabled={busy} className="rounded-xl border border-red-300 px-5 py-2 text-red-600 disabled:opacity-50">برگشت رسید</button>
        </form>
      )}
    </div>
  );
}

export default function AdminPurchases() {
  const [v, setV] = useState(0);
  const { data, loading } = useApi('/purchases', { v });
  const { data: suppliers } = useApi('/parties', { suppliers: true });
  const { data: warehouses } = useApi('/warehouses');
  const { data: products } = useApi('/admin/products');
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState(null);
  const [f, setF] = useState({ supplierId: '', warehouseId: '', date: new Date().toISOString().slice(0, 10), invoice: '', notes: '' });
  const [items, setItems] = useState([{ productId: '', quantity: '1', unitCostToman: '' }]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const setItem = (i, k, val) => setItems((a) => a.map((x, n) => (n === i ? { ...x, [k]: val } : x)));
  const total = items.reduce((s, i) => s + num(i.quantity) * num(i.unitCostToman) * 10, 0);

  const submit = async (e) => {
    e.preventDefault(); setError('');
    const lines = items.filter((i) => i.productId).map((i) => ({ productId: Number(i.productId), quantity: num(i.quantity), unitCost: num(i.unitCostToman) * 10, discountAmount: 0 }));
    if (lines.length === 0) return setError('حداقل یک کالا اضافه کنید.');
    setBusy(true);
    try {
      await api.post('/purchases', { supplierId: Number(f.supplierId), warehouseId: Number(f.warehouseId), date: new Date(f.date).toISOString(),
        supplierInvoiceNumber: f.invoice || null, notes: f.notes || null, items: lines, paidAmount: 0, idempotencyKey: crypto.randomUUID() });
      setCreating(false); setItems([{ productId: '', quantity: '1', unitCostToman: '' }]); setV((x) => x + 1);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-black">خرید و رسید انبار</h1>
        <button onClick={() => { setCreating(true); setError(''); }} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ رسید خرید جدید</button></div>
      <p className="text-xs text-gray-400">رسید به‌صورت پیش‌نویس ساخته می‌شود؛ با «تأیید» موجودی انبار و سند حسابداری ثبت می‌شود. پرداخت به تأمین‌کننده جداگانه ثبت می‌شود (فعلاً در این پنل نیست).</p>

      {creating && (
        <form onSubmit={submit} className="space-y-4 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
          {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
          <div className="grid gap-3 md:grid-cols-4">
            <div><label className="mb-1 block text-xs text-gray-500">تأمین‌کننده</label>
              <select required value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: e.target.value })} className={field}><option value="">انتخاب</option>{Array.isArray(suppliers) && suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
            <div><label className="mb-1 block text-xs text-gray-500">انبار</label>
              <select required value={f.warehouseId} onChange={(e) => setF({ ...f, warehouseId: e.target.value })} className={field}><option value="">انتخاب</option>{Array.isArray(warehouses) && warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
            <div><label className="mb-1 block text-xs text-gray-500">تاریخ</label><input type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={field} /></div>
            <div><label className="mb-1 block text-xs text-gray-500">شماره فاکتور تأمین‌کننده</label><input value={f.invoice} onChange={(e) => setF({ ...f, invoice: e.target.value })} className={field} /></div>
          </div>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid gap-2 md:grid-cols-[1fr_110px_160px_auto]">
                <select value={it.productId} onChange={(e) => setItem(i, 'productId', e.target.value)} className={field}><option value="">کالا…</option>{Array.isArray(products) && products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select>
                <input inputMode="numeric" placeholder="تعداد" value={it.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} className={field} />
                <input inputMode="numeric" placeholder="قیمت خرید واحد (تومان)" value={it.unitCostToman} onChange={(e) => setItem(i, 'unitCostToman', e.target.value)} className={field} />
                <button type="button" onClick={() => setItems((a) => (a.length > 1 ? a.filter((_, n) => n !== i) : a))} className="text-sm text-red-500">حذف</button>
              </div>))}
            <button type="button" onClick={() => setItems((a) => [...a, { productId: '', quantity: '1', unitCostToman: '' }])} className="text-sm text-brand">+ ردیف جدید</button>
          </div>
          <div><label className="mb-1 block text-xs text-gray-500">یادداشت</label><input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className={field} /></div>
          <div className="flex flex-wrap items-center gap-4"><b>جمع: {formatToman(total)}</b>
            <button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ثبت پیش‌نویس</button>
            <button type="button" onClick={() => setCreating(false)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button></div>
        </form>
      )}

      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr>{['شماره', 'تاریخ', 'تأمین‌کننده', 'مبلغ', 'وضعیت', ''].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="py-10 text-center text-gray-400">در حال بارگذاری…</td></tr>}
            {data?.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-gray-400">رسیدی ثبت نشده است.</td></tr>}
            {data?.map((r) => (
              <Fragment key={r.id}>
                <tr className="border-t border-gray-100">
                  <td className="px-4 py-3 font-bold">{r.number}</td><td className="px-4 py-3 text-gray-500">{formatDate(r.date)}</td><td className="px-4 py-3">{r.supplier}</td>
                  <td className="px-4 py-3">{formatToman(r.totalAmount)}</td><td className="px-4 py-3"><Badge s={r.status} /></td>
                  <td className="px-4 py-3 text-end"><button onClick={() => setOpen(open === r.id ? null : r.id)} className="text-brand">جزئیات</button></td>
                </tr>
                {open === r.id && <tr key={`d${r.id}`} className="bg-gray-50"><td colSpan={6}><Detail id={r.id} onChanged={() => setV((x) => x + 1)} /></td></tr>}
              </Fragment>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
