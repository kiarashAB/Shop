import { useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';
import { ROLE_LABEL } from '../../lib/roles';
import { formatDate } from '../../lib/labels';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const STAFF = Object.keys(ROLE_LABEL);

export default function AdminUsers() {
  const { user: me } = useAuth();
  const isSuper = me.role === 'SuperAdmin';
  const [scope, setScope] = useState('staff');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [v, setV] = useState(0);
  const { data, loading } = useApi('/admin/users', { staff: scope === 'staff', search: search || undefined, v });
  const [creating, setCreating] = useState(false);
  const [nf, setNf] = useState({ userName: '', fullName: '', password: '', role: 'OrderManager' });
  const [editing, setEditing] = useState(null);
  const [ef, setEf] = useState({ role: '', isActive: true, newPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const allowedRoles = (isSuper ? STAFF : STAFF.filter((r) => r !== 'SuperAdmin' && r !== 'Admin'));

  const run = async (fn, after) => {
    setError(''); setBusy(true);
    try { await fn(); after(); setV((x) => x + 1); } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  const create = (e) => { e.preventDefault(); run(() => api.post('/admin/users', nf), () => { setCreating(false); setNf({ userName: '', fullName: '', password: '', role: 'OrderManager' }); }); };
  const save = (e) => { e.preventDefault(); run(() => api.put(`/admin/users/${editing.id}`, { role: ef.role, isActive: ef.isActive, newPassword: ef.newPassword || null }), () => setEditing(null)); };
  const roleLabel = (r) => (r === 'Customer' ? 'مشتری' : ROLE_LABEL[r] ?? r);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">کاربران</h1>
        {scope === 'staff' && <button onClick={() => { setCreating(true); setEditing(null); setError(''); }} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ کارمند جدید</button>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-grid grid-cols-2 rounded-2xl bg-surface p-1 text-sm">
          {[['staff', 'کارکنان'], ['customers', 'مشتریان']].map(([k, l]) => <button key={k} onClick={() => setScope(k)} className={`rounded-xl px-6 py-2 ${scope === k ? 'bg-white font-bold shadow-sm' : 'text-gray-500'}`}>{l}</button>)}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="نام یا نام کاربری" className="w-56 rounded-xl border border-gray-200 px-4 py-2 text-sm outline-none focus:border-brand" />
          <button className="rounded-xl bg-navy px-4 py-2 text-sm text-white">جستجو</button>
        </form>
      </div>
      {error && <p className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-600">{error}</p>}

      {creating && (
        <form onSubmit={create} className="grid gap-3 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)] md:grid-cols-4">
          <div><label className="mb-1 block text-xs text-gray-500">نام کاربری</label><input required dir="ltr" value={nf.userName} onChange={(e) => setNf({ ...nf, userName: e.target.value })} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">نام و نام خانوادگی</label><input required value={nf.fullName} onChange={(e) => setNf({ ...nf, fullName: e.target.value })} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">رمز (حداقل ۸ کاراکتر)</label><input required type="password" minLength={8} value={nf.password} onChange={(e) => setNf({ ...nf, password: e.target.value })} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">نقش</label><select value={nf.role} onChange={(e) => setNf({ ...nf, role: e.target.value })} className={field}>{allowedRoles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></div>
          <div className="flex gap-3 md:col-span-4"><button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ساخت حساب</button>
            <button type="button" onClick={() => setCreating(false)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button></div>
        </form>
      )}

      {editing && (
        <form onSubmit={save} className="grid gap-3 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)] md:grid-cols-4">
          <h2 className="font-bold md:col-span-4">ویرایش {editing.fullName} ({editing.userName})</h2>
          {editing.role !== 'Customer' && <div><label className="mb-1 block text-xs text-gray-500">نقش</label>
            <select value={ef.role} onChange={(e) => setEf({ ...ef, role: e.target.value })} className={field}>{(isSuper ? STAFF : allowedRoles.concat(ef.role).filter((x, i, a) => a.indexOf(x) === i)).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></div>}
          <div><label className="mb-1 block text-xs text-gray-500">رمز جدید (اختیاری)</label><input type="password" minLength={8} value={ef.newPassword} onChange={(e) => setEf({ ...ef, newPassword: e.target.value })} className={field} /></div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={ef.isActive} onChange={(e) => setEf({ ...ef, isActive: e.target.checked })} /> حساب فعال</label>
          <div className="flex items-end gap-3"><button disabled={busy} className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">ذخیره</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button></div>
        </form>
      )}

      <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr>{['نام', 'نام کاربری', 'نقش', 'عضویت', 'وضعیت', ''].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="py-10 text-center text-gray-400">در حال بارگذاری…</td></tr>}
            {data?.map((u) => (
              <tr key={u.id} className="border-t border-gray-100">
                <td className="px-4 py-3 font-medium">{u.fullName}</td><td className="px-4 py-3 text-gray-500" dir="ltr">{u.userName}</td>
                <td className="px-4 py-3">{roleLabel(u.role)}</td><td className="px-4 py-3 text-gray-500">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-3 py-1 text-xs ${u.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{u.isActive ? 'فعال' : 'غیرفعال'}</span></td>
                <td className="px-4 py-3 text-end">{u.id !== me.id && <button onClick={() => { setEditing(u); setCreating(false); setError(''); setEf({ role: u.role, isActive: u.isActive, newPassword: '' }); }} className="text-brand">ویرایش</button>}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
