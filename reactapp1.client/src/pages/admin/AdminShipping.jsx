import { useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { formatToman } from '../../lib/format';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const blank = { name: '', description: '', priceToman: '0', sortOrder: '0', isActive: true };

export default function AdminShipping() {
  const [v, setV] = useState(0);
  const { data } = useApi('/admin/shipping-methods', { v });
  const [editing, setEditing] = useState(null);
  const [f, setF] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    const body = { name: f.name, description: f.description || null, price: (Number(String(f.priceToman).replace(/[^\d]/g, '')) || 0) * 10, sortOrder: Number(f.sortOrder) || 0, isActive: f.isActive };
    try {
      if (editing === 'new') await api.post('/admin/shipping-methods', body); else await api.put(`/admin/shipping-methods/${editing}`, body);
      setEditing(null); setV((x) => x + 1);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">روش‌های ارسال</h1>
        <button onClick={() => { setEditing('new'); setF(blank); setError(''); }} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ روش جدید</button>
      </div>
      {editing !== null && (
        <form onSubmit={submit} className="grid gap-3 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)] md:grid-cols-3">
          {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600 md:col-span-3">{error}</p>}
          <div><label className="mb-1 block text-xs text-gray-500">نام</label><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">هزینه (تومان؛ ۰ = رایگان)</label><input inputMode="numeric" value={f.priceToman} onChange={(e) => setF({ ...f, priceToman: e.target.value })} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">ترتیب</label><input type="number" value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: e.target.value })} className={field} /></div>
          <div className="md:col-span-2"><label className="mb-1 block text-xs text-gray-500">توضیح (مثلاً زمان تحویل)</label><input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={field} /></div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> فعال</label>
          <div className="flex gap-3 md:col-span-3"><button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ذخیره</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button></div>
        </form>
      )}
      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr>{['نام', 'هزینه', 'توضیح', 'وضعیت', ''].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>{data?.map((m) => (
            <tr key={m.id} className="border-t border-gray-100">
              <td className="px-4 py-3 font-medium">{m.name}</td><td className="px-4 py-3">{m.price > 0 ? formatToman(m.price) : 'رایگان'}</td><td className="px-4 py-3 text-gray-500">{m.description ?? '—'}</td>
              <td className="px-4 py-3"><span className={`rounded-full px-3 py-1 text-xs ${m.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{m.isActive ? 'فعال' : 'غیرفعال'}</span></td>
              <td className="px-4 py-3 text-end"><button onClick={() => { setEditing(m.id); setError(''); setF({ name: m.name, description: m.description ?? '', priceToman: String(Math.round(m.price / 10)), sortOrder: String(m.sortOrder), isActive: m.isActive }); }} className="text-brand">ویرایش</button></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
