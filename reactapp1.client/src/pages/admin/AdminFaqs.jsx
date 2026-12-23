import { useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { errMsg } from '../../lib/errors';

const field = 'w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand';
const blank = { question: '', answer: '', sortOrder: '0', isActive: true };

export default function AdminFaqs() {
  const [v, setV] = useState(0);
  const { data, loading, error: loadError } = useApi('/admin/faqs', { v });
  const [editing, setEditing] = useState(null);
  const [f, setF] = useState(blank);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault(); setError('');
    const body = { question: f.question, answer: f.answer, sortOrder: Number(f.sortOrder) || 0, isActive: f.isActive };
    try {
      if (editing === 'new') await api.post('/admin/faqs', body); else await api.put(`/admin/faqs/${editing}`, body);
      setEditing(null); setV((x) => x + 1);
    } catch (err) { setError(errMsg(err)); }
  };
  const remove = async (x) => {
    if (!window.confirm('این سؤال حذف شود؟')) return;
    try { await api.delete(`/admin/faqs/${x.id}`); setV((n) => n + 1); } catch (err) { setError(errMsg(err)); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">سؤالات متداول</h1>
        <button onClick={() => { setEditing('new'); setF(blank); setError(''); }} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white">+ سؤال جدید</button>
      </div>
      {editing !== null && (
        <form onSubmit={submit} className="grid gap-3 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
          {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
          <div><label className="mb-1 block text-xs text-gray-500">سؤال</label><input required maxLength={300} value={f.question} onChange={set('question')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">پاسخ</label><textarea required rows={4} maxLength={2000} value={f.answer} onChange={set('answer')} className={field} /></div>
          <div><label className="mb-1 block text-xs text-gray-500">ترتیب نمایش</label><input type="number" value={f.sortOrder} onChange={set('sortOrder')} className={field} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={set('isActive')} /> فعال</label>
          <div className="flex gap-3"><button className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white">ذخیره</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm">انصراف</button></div>
        </form>
      )}
      {editing === null && error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
      {loading && <p className="text-gray-400">در حال بارگذاری…</p>}
      {loadError && <p className="text-red-600">دریافت سؤالات ممکن نشد.</p>}
      {data?.length === 0 && <p className="text-gray-400">هنوز سؤالی ثبت نشده است. تا وقتی سؤالی فعال نباشد، این بخش در سایت نمایش داده نمی‌شود.</p>}
      <div className="space-y-3">
        {data?.map((x) => (
          <div key={x.id} className="flex items-start justify-between gap-4 rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
            <div className="min-w-0"><div className="font-bold">{x.question}</div><div className="mt-1 line-clamp-2 text-sm text-gray-500">{x.answer}</div>
              <span className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs ${x.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{x.isActive ? 'فعال' : 'غیرفعال'}</span></div>
            <div className="flex gap-4 text-sm"><button onClick={() => { setEditing(x.id); setError(''); setF({ question: x.question, answer: x.answer, sortOrder: String(x.sortOrder), isActive: x.isActive }); }} className="text-brand">ویرایش</button>
              <button onClick={() => remove(x)} className="text-red-600">حذف</button></div>
          </div>
        ))}
      </div>
    </div>
  );
}
