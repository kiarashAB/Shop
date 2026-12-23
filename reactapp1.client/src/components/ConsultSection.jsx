import { useState } from 'react';
import api from '../api/client';
import { errMsg } from '../lib/errors';

const field = 'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-brand';
const KINDS = [['consult', 'درخواست مشاوره'], ['inquiry', 'استعلام قیمت / موجودی'], ['other', 'سایر']];

export default function ConsultSection({ title, description }) {
  const [f, setF] = useState({ name: '', phone: '', kind: 'consult', message: '' });
  const [state, setState] = useState({ busy: false, done: false, error: '' });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, done: false, error: '' });
    try {
      await api.post('/contact-requests', f);
      setF({ name: '', phone: '', kind: 'consult', message: '' });
      setState({ busy: false, done: true, error: '' });
    } catch (err) { setState({ busy: false, done: false, error: errMsg(err) }); }
  };

  return (
    <section className="mt-16 bg-secondary py-14">
      <div className="mx-auto grid max-w-[1100px] gap-8 px-4 md:grid-cols-2 md:px-6">
        <div className="flex flex-col justify-center">
          <h2 className="text-2xl font-black md:text-3xl">{title}</h2>
          {description && <p className="mt-4 leading-8 text-gray-600">{description}</p>}
        </div>
        <form onSubmit={submit} className="space-y-3 rounded-3xl bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
          {state.done && <p role="status" className="rounded-xl bg-green-50 px-4 py-2 text-sm text-green-700">درخواست شما ثبت شد. به‌زودی با شما تماس می‌گیریم.</p>}
          {state.error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{state.error}</p>}
          <input required value={f.name} onChange={set('name')} placeholder="نام و نام خانوادگی" maxLength={100} className={field} />
          <input required dir="ltr" inputMode="tel" value={f.phone} onChange={set('phone')} placeholder="شماره موبایل (۰۹…)" className={`${field} text-end`} />
          <select value={f.kind} onChange={set('kind')} className={field}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <textarea rows={3} value={f.message} onChange={set('message')} placeholder="توضیحات (اختیاری)" maxLength={1000} className={field} />
          <button disabled={state.busy} className="w-full rounded-xl bg-brand py-3 text-sm font-bold text-white disabled:opacity-50">{state.busy ? 'در حال ارسال…' : 'ثبت درخواست'}</button>
        </form>
      </div>
    </section>
  );
}
