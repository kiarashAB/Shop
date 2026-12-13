import { Link, useParams } from 'react-router-dom';
import useApi from '../../hooks/useApi';
import { formatNumber, formatToman } from '../../lib/format';
import { PAYMENT_STATE, formatDate } from '../../lib/labels';

// فاکتور قابل چاپ (Ctrl+P یا دکمه چاپ). نوار کناری و هدر هنگام چاپ پنهان می‌شوند.
export default function AdminInvoice() {
  const { id } = useParams();
  const { data, loading, error } = useApi(`/admin/orders/${id}`);
  if (loading) return <p className="py-10 text-center text-gray-400">در حال بارگذاری…</p>;
  if (error || !data) return <p className="py-10 text-center text-red-600">سفارش یافت نشد.</p>;
  const o = data.order;

  return (
    <div>
      <style>{`@media print { header, aside, .no-print { display: none !important; } body { background: #fff; } .invoice { box-shadow: none !important; } }`}</style>
      <div className="no-print mb-4 flex gap-3">
        <button onClick={() => window.print()} className="rounded-xl bg-navy px-5 py-2 text-sm text-white">چاپ فاکتور</button>
        <Link to={`/admin/orders/${id}`} className="rounded-xl border border-gray-200 px-5 py-2 text-sm">بازگشت به سفارش</Link>
      </div>
      <div className="invoice mx-auto max-w-3xl rounded-3xl bg-white p-8 text-sm shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <div className="flex items-start justify-between border-b border-gray-200 pb-5">
          <div><div className="text-3xl font-light">گلرخ</div><div className="mt-1 text-gray-500">فاکتور فروش</div></div>
          <div className="text-end leading-7"><div>شماره: <b>{o.number}</b></div><div>تاریخ: {formatDate(o.createdAt)}</div><div>وضعیت پرداخت: {PAYMENT_STATE[o.paymentState]}</div></div>
        </div>
        <div className="grid gap-4 border-b border-gray-200 py-5 md:grid-cols-2 leading-7">
          <div><div className="font-bold">خریدار</div><div>{o.recipientName} · {o.phone}</div><div>{o.province}، {o.city}</div><div>{o.fullAddress}</div><div>کد پستی: {o.postalCode}</div></div>
          <div><div className="font-bold">روش ارسال</div><div>{o.shippingMethodName}</div>{o.shipment && <div>کد رهگیری: {o.shipment.trackingCode}</div>}</div>
        </div>
        <table className="mt-5 w-full">
          <thead className="text-gray-500"><tr>{['ردیف', 'کالا', 'تعداد', 'قیمت واحد', 'جمع'].map((h) => <th key={h} className="border-b border-gray-200 py-2 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {o.items.map((i, n) => (
              <tr key={i.productId} className="border-b border-gray-100">
                <td className="py-2">{formatNumber(n + 1)}</td><td>{i.productName}<div className="text-xs text-gray-400">{i.sku}</div></td>
                <td>{formatNumber(i.quantity)}</td><td>{formatToman(i.unitPrice)}</td><td>{formatToman(i.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ms-auto mt-5 w-72 space-y-1.5 leading-7">
          <div className="flex justify-between"><span>جمع کالاها</span><span>{formatToman(o.subtotal)}</span></div>
          {o.discountAmount > 0 && <div className="flex justify-between text-green-700"><span>تخفیف{o.discountCode ? ` (${o.discountCode})` : ''}</span><span>−{formatToman(o.discountAmount)}</span></div>}
          <div className="flex justify-between"><span>هزینه ارسال</span><span>{o.shippingCost > 0 ? formatToman(o.shippingCost) : 'رایگان'}</span></div>
          <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-black"><span>مبلغ قابل پرداخت</span><span>{formatToman(o.total)}</span></div>
          <div className="flex justify-between text-gray-500"><span>پرداخت‌شده</span><span>{formatToman(o.paidAmount)}</span></div>
        </div>
      </div>
    </div>
  );
}
