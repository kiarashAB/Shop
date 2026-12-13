import { useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { formatNumber, formatToman } from '../../lib/format';
import { formatDate } from '../../lib/labels';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const blank = { code: '', type: 'Percent', value: '', minToman: '0', maxUses: '', startsAt: '', endsAt: '', isActive: true };
const toLocal = (iso) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export default function AdminDiscounts() {
  const [version, setVersion] = useState(0);
  const { data, loading, error: loadError } = useApi('/admin/discounts', { v: version });
  const [editing, setEditing] = useState(null); // null | 'new' | id
  const [f, setF] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const startNew = () => { setEditing('new'); setF(blank); setError(''); };
  const startEdit = (d) => {
    setEditing(d.id); setError('');
    setF({
      code: d.code, type: d.type, value: String(d.type === 'FixedAmount' ? Math.round(d.value / 10) : d.value),
      minToman: String(Math.round(d.minOrderAmount / 10)), maxUses: d.maxUses ?? '', startsAt: toLocal(d.startsAt), endsAt: toLocal(d.endsAt), isActive: d.isActive,
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const num = (v) => Number(String(v).replace(/[^\d]/g, '')) || 0;
    const body = {
      code: f.code.trim(), type: f.type,
      value: f.type === 'FixedAmount' ? num(f.value) * 10 : Number(f.value),
      minOrderAmount: num(f.minToman) * 10, maxUses: f.maxUses === '' ? null : Number(f.maxUses),
      startsAt: f.startsAt ? new Date(f.startsAt).toISOString() : null, endsAt: f.endsAt ? new Date(f.endsAt).toISOString() : null,
      isActive: f.isActive,
    };
    setBusy(true);
    try {
      if (editing === 'new') await api.post('/admin/discounts', body);
      else await api.put(`/admin/discounts/${editing}`, body);
      setEditing(null); setVersion((v) => v + 1);
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">کدهای تخفیف</h1>
        <button onClick={startNew} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ کد جدید</button>
      </div>

      {editing !== null && (
        <form onSubmit={submit} className="grid gap-3 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)] md:grid-cols-3">
          <h2 className="font-bold md:col-span-3">{editing === 'new' ? 'کد تخفیف جدید' : 'ویرایش کد تخفیف'}</h2>
          {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600 md:col-span-3">{error}</p>}
          <div><label className="mb-1 block text-xs text-gray-500">کد (بدون فاصله)</label><input required dir="ltr" value={f.code} onChange={set('code')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">نوع</label>
            <select value={f.type} onChange={set('type')} className={field}><option value="Percent">درصدی</option><option value="FixedAmount">مبلغ ثابت</option></select></div>
          <div><label className="mb-1 block text-xs text-gray-500">{f.type === 'Percent' ? 'درصد (۱ تا ۱۰۰)' : 'مبلغ (تومان)'}</label><input required inputMode="numeric" value={f.value} onChange={set('value')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">حداقل مبلغ سفارش (تومان)</label><input inputMode="numeric" value={f.minToman} onChange={set('minToman')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">سقف دفعات استفاده (خالی = نامحدود)</label><input type="number" min="1" value={f.maxUses} onChange={set('maxUses')} className={field} /></div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={set('isActive')} /> فعال</label>
          <div><label className="mb-1 block text-xs text-gray-500">شروع (اختیاری)</label><input type="datetime-local" value={f.startsAt} onChange={set('startsAt')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">پایان (اختیاری)</label><input type="datetime-local" value={f.endsAt} onChange={set('endsAt')} className={field} /></div>
          <div className="flex items-end gap-3">
            <button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ذخیره</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr>{['کد', 'مقدار', 'حداقل سفارش', 'استفاده', 'بازه', 'وضعیت', ''].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="py-10 text-center text-gray-400">در حال بارگذاری…</td></tr>}
            {loadError && <tr><td colSpan={7} className="py-10 text-center text-red-600">دریافت کدها ممکن نشد.</td></tr>}
            {data?.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-gray-400">کدی ثبت نشده است.</td></tr>}
            {data?.map((d) => (
              <tr key={d.id} className="border-t border-gray-100">
                <td className="px-4 py-3 font-bold" dir="ltr">{d.code}</td>
                <td className="px-4 py-3">{d.type === 'Percent' ? `${formatNumber(d.value)}٪` : formatToman(d.value)}</td>
                <td className="px-4 py-3">{d.minOrderAmount > 0 ? formatToman(d.minOrderAmount) : '—'}</td>
                <td className="px-4 py-3">{formatNumber(d.usedCount)}{d.maxUses ? ` / ${formatNumber(d.maxUses)}` : ''}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{d.startsAt ? formatDate(d.startsAt) : '—'} تا {d.endsAt ? formatDate(d.endsAt) : '—'}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-3 py-1 text-xs ${d.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{d.isActive ? 'فعال' : 'غیرفعال'}</span></td>
                <td className="px-4 py-3 text-end"><button onClick={() => startEdit(d)} className="text-brand">ویرایش</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
