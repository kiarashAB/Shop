import { useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';

const STATUS = { New: 'جدید', InProgress: 'در حال پیگیری', Done: 'انجام شد' };
const KIND = { consult: 'مشاوره', inquiry: 'استعلام', other: 'سایر' };

export default function AdminRequests() {
  const [v, setV] = useState(0);
  const [status, setStatus] = useState('');
  const { data, loading, error: loadError } = useApi('/admin/contact-requests', { status: status || undefined, v });
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});

  const save = async (r, nextStatus) => {
    setError('');
    try {
      await api.put(`/admin/contact-requests/${r.id}`, { status: nextStatus ?? r.status, adminNote: (notes[r.id] ?? r.adminNote ?? '') || null });
      setV((x) => x + 1);
    } catch (err) { setError(errMsg(err)); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">درخواست‌های مشاوره و استعلام</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm">
          <option value="">همه وضعیت‌ها</option>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
      {loading && <p className="text-gray-400">در حال بارگذاری…</p>}
      {loadError && <p className="text-red-600">دریافت درخواست‌ها ممکن نشد.</p>}
      {data?.length === 0 && <p className="text-gray-400">درخواستی وجود ندارد.</p>}
      <div className="space-y-3">
        {data?.map((r) => (
          <div key={r.id} className="rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><span className="font-bold">{r.name}</span> <a dir="ltr" href={`tel:${r.phone}`} className="text-brand">{r.phone}</a></div>
              <div className="text-xs text-gray-500">{KIND[r.kind] ?? r.kind} · {new Date(r.createdAt + (r.createdAt.endsWith('Z') ? '' : 'Z')).toLocaleString('fa-IR')}</div>
            </div>
            {r.message && <p className="mt-2 whitespace-pre-line text-sm text-gray-600">{r.message}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select value={r.status} onChange={(e) => save(r, e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm">
                {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <input defaultValue={r.adminNote ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))} placeholder="یادداشت داخلی" maxLength={500} className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm" />
              <button onClick={() => save(r)} className="rounded-xl bg-navy px-4 py-2 text-sm text-white">ذخیره یادداشت</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
