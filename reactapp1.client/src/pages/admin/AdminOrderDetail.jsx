import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/client';
import OrderSummary from '../../components/OrderSummary';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { formatNumber, formatToman } from '../../lib/format';
import { PAYMENT_STATE, formatDateTime } from '../../lib/labels';
import { can } from '../../lib/roles';

const card = 'rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)]';
const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const METHODS = { Cash: 'نقد', Card: 'کارت‌خوان', Transfer: 'کارت به کارت / واریز', Cheque: 'چک' };

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [version, setVersion] = useState(0);
  const { data, loading, error } = useApi(`/admin/orders/${id}`, { v: version });
  const canEdit = can(user, 'ordersEdit');
  const canPay = can(user, 'payments');
  const { data: accounts } = useApi(canPay ? '/admin/orders/payment-accounts' : null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [ship, setShip] = useState({ carrier: '', trackingCode: '', note: '' });
  const [cancelReason, setCancelReason] = useState('');
  const [pay, setPay] = useState({ amount: '', method: 'Transfer', financialAccountId: '', referenceNumber: '', note: '' });
  const idempotencyKey = useMemo(() => crypto.randomUUID(), [version]);

  if (loading && !data) return <p className="py-10 text-center text-gray-400">در حال بارگذاری…</p>;
  if (error || !data) return <p className="py-10 text-center text-red-600">سفارش یافت نشد. <Link to="/admin/orders" className="text-brand">بازگشت</Link></p>;
  const { order: o, payments, customer } = data;
  const remaining = Math.max(0, o.total - o.paidAmount);
  const accountList = Array.isArray(accounts) ? accounts : [];

  const run = async (fn, okText) => {
    setBusy(true); setMsg({ type: '', text: '' });
    try { await fn(); setMsg({ type: 'ok', text: okText }); setVersion((v) => v + 1); }
    catch (err) { setMsg({ type: 'err', text: errMsg(err) }); }
    finally { setBusy(false); }
  };
  const setStatus = (status) => run(() => api.post(`/admin/orders/${id}/status`, { status, note: null }), 'وضعیت سفارش تغییر کرد.');
  const submitShipment = (e) => {
    e.preventDefault();
    run(() => api.post(`/admin/orders/${id}/shipment`, { carrier: ship.carrier, trackingCode: ship.trackingCode, note: ship.note || null }), 'اطلاعات ارسال ثبت شد.');
  };
  const submitCancel = (e) => {
    e.preventDefault();
    if (!window.confirm('این سفارش لغو شود؟ موجودی کالاها به انبار برمی‌گردد.')) return;
    run(() => api.post(`/admin/orders/${id}/cancel`, { reason: cancelReason }), 'سفارش لغو شد.');
  };
  const submitPayment = (e) => {
    e.preventDefault();
    const toman = Number(String(pay.amount).replace(/[^\d]/g, ''));
    if (!toman) return setMsg({ type: 'err', text: 'مبلغ را وارد کنید.' });
    run(() => api.post(`/admin/orders/${id}/payments`, {
      amount: toman * 10, method: pay.method, financialAccountId: Number(pay.financialAccountId),
      date: null, referenceNumber: pay.referenceNumber || null, idempotencyKey, note: pay.note || null,
    }), 'پرداخت ثبت شد.').then(() => setPay((p) => ({ ...p, amount: '', referenceNumber: '', note: '' })));
  };

  const open = o.status !== 'Cancelled' && o.status !== 'Delivered';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/orders" className="text-xs text-gray-500 hover:text-brand">← همه سفارش‌ها</Link>
          <h1 className="text-2xl font-black">سفارش {o.number}</h1>
          <p className="text-sm text-gray-500">{formatDateTime(o.createdAt)}</p>
        </div>
        <div className="flex items-center gap-3"><StatusBadge status={o.status} /><span className="text-sm text-gray-500">{PAYMENT_STATE[o.paymentState]}</span>
          <Link to={`/admin/orders/${id}/invoice`} className="rounded-xl border border-gray-200 px-4 py-2 text-sm hover:border-brand hover:text-brand">فاکتور</Link></div>
      </div>

      {msg.text && <p className={`rounded-2xl px-5 py-3 text-sm ${msg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg.text}</p>}

      <section className={card}>
        <h2 className="mb-4 font-bold">کالاها</h2>
        <ul className="divide-y divide-gray-100 text-sm">
          {o.items.map((i) => (
            <li key={i.productId} className="flex items-center gap-4 py-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-gray-100">{i.imageUrl && <img src={i.imageUrl} alt="" className="h-full w-full object-cover" loading="lazy" />}</div>
              <div className="flex-1">{i.productName}<div className="text-xs text-gray-400">{i.sku}</div></div>
              <div className="text-gray-500">{formatNumber(i.quantity)} × {formatToman(i.unitPrice)}</div>
              <div className="w-32 text-start font-bold">{formatToman(i.lineTotal)}</div>
            </li>
          ))}
        </ul>
        <div className="mt-4 max-w-sm"><OrderSummary quote={{ subtotal: o.subtotal, discountAmount: o.discountAmount, discountCode: o.discountCode, shippingCost: o.shippingCost, total: o.total }} /></div>
        <p className="mt-3 text-sm text-gray-500">پرداخت‌شده: {formatToman(o.paidAmount)} · مانده: {formatToman(remaining)}</p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={`${card} text-sm leading-7`}>
          <h2 className="mb-2 font-bold">گیرنده و آدرس</h2>
          <p>{o.recipientName} · {o.phone}</p>
          <p>{o.province}، {o.city} — {o.fullAddress}</p>
          <p className="text-gray-500">کد پستی: {o.postalCode} · روش ارسال: {o.shippingMethodName}</p>
          {o.note && <p className="mt-2 rounded-xl bg-gray-50 p-3">یادداشت مشتری: {o.note}</p>}
          {customer && <p className="mt-2 text-gray-500">حساب مشتری: {customer.name}{customer.email ? ` · ${customer.email}` : ''}</p>}
          {o.status === 'Cancelled' && <p className="mt-2 rounded-xl bg-red-50 p-3 text-red-700">لغو شد: {o.cancelReason}</p>}
        </section>
        <section className={`${card} text-sm`}>
          <h2 className="mb-2 font-bold">تاریخچه</h2>
          <ul className="space-y-2">
            {o.history.map((h, i) => <li key={i} className="flex justify-between gap-3"><span><StatusBadge status={h.status} />{h.note && <span className="ms-2 text-gray-500">{h.note}</span>}</span><span className="text-gray-400">{formatDateTime(h.at)}</span></li>)}
          </ul>
          {o.shipment && <p className="mt-3 rounded-xl bg-indigo-50 p-3 text-indigo-800">ارسال با {o.shipment.carrier} — کد رهگیری: <b>{o.shipment.trackingCode}</b></p>}
        </section>
      </div>

      <section className={card}>
        <h2 className="mb-3 font-bold">پرداخت‌ها</h2>
        {payments.length === 0 ? <p className="text-sm text-gray-400">پرداختی ثبت نشده است.</p> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {payments.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{p.number} · {METHODS[p.method] ?? p.method}{p.referenceNumber ? ` · ${p.referenceNumber}` : ''}</span><span><b>{formatToman(p.amount)}</b> <span className="text-gray-400">{formatDateTime(p.date)}</span></span></li>)}
          </ul>
        )}
        {canPay && open && remaining > 0 && (
          <form onSubmit={submitPayment} className="mt-5 grid gap-3 border-t border-gray-100 pt-5 md:grid-cols-2">
            <div><label className="mb-1 block text-xs text-gray-500">مبلغ (تومان) — مانده: {formatToman(remaining)}</label>
              <input required inputMode="numeric" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} placeholder={String(Math.round(remaining / 10))} className={field} /></div>
            <div><label className="mb-1 block text-xs text-gray-500">روش پرداخت</label>
              <select value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })} className={field}>{Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div><label className="mb-1 block text-xs text-gray-500">حساب دریافت (صندوق/بانک)</label>
              <select required value={pay.financialAccountId} onChange={(e) => setPay({ ...pay, financialAccountId: e.target.value })} className={field}>
                <option value="">انتخاب کنید</option>{accountList.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            <div><label className="mb-1 block text-xs text-gray-500">شماره پیگیری / مرجع</label>
              <input value={pay.referenceNumber} onChange={(e) => setPay({ ...pay, referenceNumber: e.target.value })} className={field} /></div>
            <div className="md:col-span-2"><button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ثبت پرداخت</button></div>
          </form>
        )}
      </section>

      {canEdit && open && (
        <section className={`${card} space-y-6`}>
          <h2 className="font-bold">عملیات سفارش</h2>
          {o.status === 'PendingPayment' && (
            <div><button disabled={busy} onClick={() => setStatus('Processing')} className="rounded-xl bg-navy px-6 py-2.5 text-sm text-white disabled:opacity-50">تأیید سفارش و شروع پردازش</button></div>
          )}
          {(o.status === 'Processing' || o.status === 'Shipped') && (
            <form onSubmit={submitShipment} className="grid gap-3 md:grid-cols-3">
              <div><label className="mb-1 block text-xs text-gray-500">شرکت حمل (پست، تیپاکس، پیک…)</label><input required value={ship.carrier} onChange={(e) => setShip({ ...ship, carrier: e.target.value })} className={field} /></div>
              <div><label className="mb-1 block text-xs text-gray-500">کد رهگیری</label><input required value={ship.trackingCode} onChange={(e) => setShip({ ...ship, trackingCode: e.target.value })} className={field} /></div>
              <div><label className="mb-1 block text-xs text-gray-500">یادداشت</label><input value={ship.note} onChange={(e) => setShip({ ...ship, note: e.target.value })} className={field} /></div>
              <div className="md:col-span-3"><button disabled={busy} className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm text-white disabled:opacity-50">{o.status === 'Shipped' ? 'اصلاح اطلاعات ارسال' : 'ثبت ارسال'}</button></div>
            </form>
          )}
          {o.status === 'Shipped' && (
            <div><button disabled={busy} onClick={() => setStatus('Delivered')} className="rounded-xl bg-green-600 px-6 py-2.5 text-sm text-white disabled:opacity-50">تحویل به مشتری انجام شد</button></div>
          )}
          <form onSubmit={submitCancel} className="flex flex-wrap items-end gap-3 border-t border-gray-100 pt-5">
            <div className="min-w-64 flex-1"><label className="mb-1 block text-xs text-gray-500">دلیل لغو</label><input required value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className={field} /></div>
            <button disabled={busy} className="rounded-xl border border-red-300 px-6 py-2 text-sm text-red-600 disabled:opacity-50">لغو سفارش</button>
          </form>
        </section>
      )}
    </div>
  );
}
