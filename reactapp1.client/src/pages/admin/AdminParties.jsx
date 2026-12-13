import { Fragment, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { formatToman } from '../../lib/format';
import { formatDate } from '../../lib/labels';
import { can } from '../../lib/roles';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const blank = { name: '', phone: '', email: '', address: '', isCustomer: false, isSupplier: true, notes: '' };

function Ledger({ id }) {
  const { data, loading } = useApi(`/parties/${id}/ledger`);
  if (loading) return <p className="p-4 text-sm text-gray-400">در حال بارگذاری…</p>;
  if (!data) return <p className="p-4 text-sm text-red-600">دریافت گردش حساب ممکن نشد.</p>;
  return (
    <div className="p-4 text-sm">
      <p className="mb-2 font-bold">مانده: {formatToman(Math.abs(data.balance))} ({data.status})</p>
      {data.rows.length === 0 ? <p className="text-gray-400">گردشی ثبت نشده است.</p> : (
        <table className="w-full"><thead className="text-gray-500"><tr>{['تاریخ', 'سند', 'شرح', 'بدهکار', 'بستانکار', 'مانده'].map((h) => <th key={h} className="py-1 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>{data.rows.map((r, i) => <tr key={i} className="border-t border-gray-100"><td className="py-1">{formatDate(r.date)}</td><td>{r.documentNumber}</td><td>{r.description}</td><td>{r.debit ? formatToman(r.debit) : '—'}</td><td>{r.credit ? formatToman(r.credit) : '—'}</td><td>{formatToman(r.balance)}</td></tr>)}</tbody></table>
      )}
    </div>
  );
}

export default function AdminParties() {
  const { user } = useAuth();
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [v, setV] = useState(0);
  const { data, loading } = useApi('/parties', { search: search || undefined, suppliers: kind === 'suppliers' ? true : undefined, customers: kind === 'customers' ? true : undefined, v });
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState(blank);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const canLedger = can(user, 'finance');

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { await api.post('/parties', { ...f, phone: f.phone || null, email: f.email || null, address: f.address || null, notes: f.notes || null }); setCreating(false); setF(blank); setV((x) => x + 1); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-black">طرف‌حساب‌ها</h1>
        <button onClick={() => { setCreating(true); setError(''); }} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ طرف‌حساب جدید</button></div>
      <div className="flex flex-wrap items-center gap-3">
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm">
          <option value="">همه</option><option value="suppliers">تأمین‌کنندگان</option><option value="customers">مشتریان</option></select>
        <form onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="نام یا تلفن" className="w-56 rounded-xl border border-gray-200 px-4 py-2 text-sm outline-none focus:border-brand" />
          <button className="rounded-xl bg-navy px-4 py-2 text-sm text-white">جستجو</button></form>
      </div>
      {creating && (
        <form onSubmit={submit} className="grid gap-3 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)] md:grid-cols-3">
          {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600 md:col-span-3">{error}</p>}
          <div><label className="mb-1 block text-xs text-gray-500">نام</label><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">تلفن</label><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">ایمیل</label><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={field} /></div>
          <div className="md:col-span-3"><label className="mb-1 block text-xs text-gray-500">آدرس</label><input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} className={field} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isSupplier} onChange={(e) => setF({ ...f, isSupplier: e.target.checked })} /> تأمین‌کننده</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isCustomer} onChange={(e) => setF({ ...f, isCustomer: e.target.checked })} /> مشتری</label>
          <div className="flex gap-3"><button disabled={busy} className="rounded-xl bg-brand px-6 py-2 text-sm font-bold text-white disabled:opacity-50">ذخیره</button>
            <button type="button" onClick={() => setCreating(false)} className="rounded-xl border border-gray-200 px-6 py-2 text-sm">انصراف</button></div>
        </form>
      )}
      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr>{['نام', 'تلفن', 'نوع', 'مانده حساب', ''].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="py-10 text-center text-gray-400">در حال بارگذاری…</td></tr>}
            {data?.map((p) => (
              <Fragment key={p.id}>
                <tr className="border-t border-gray-100">
                  <td className="px-4 py-3 font-medium">{p.name}</td><td className="px-4 py-3 text-gray-500">{p.phone ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{[p.isSupplier && 'تأمین‌کننده', p.isCustomer && 'مشتری'].filter(Boolean).join('، ')}</td>
                  <td className="px-4 py-3">{p.balance === 0 ? 'تسویه' : `${formatToman(Math.abs(p.balance))} ${p.balance > 0 ? '(طلب)' : '(بدهی)'}`}</td>
                  <td className="px-4 py-3 text-end">{canLedger && <button onClick={() => setOpen(open === p.id ? null : p.id)} className="text-brand">گردش حساب</button>}</td>
                </tr>
                {open === p.id && <tr key={`l${p.id}`} className="bg-gray-50"><td colSpan={5}><Ledger id={p.id} /></td></tr>}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
