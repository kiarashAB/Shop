import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import useTitle from '../hooks/useTitle';
import { errMsg } from '../lib/errors';

const field = 'w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-brand';

export default function ResetPassword() {
  useTitle('تعیین رمز جدید');
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!token) return <p className="py-32 text-center text-gray-500">لینک نامعتبر است. <Link to="/forgot-password" className="text-brand">درخواست لینک جدید</Link></p>;

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (pw !== pw2) return setError('رمزها یکسان نیستند.');
    setBusy(true);
    try { await api.post('/auth/reset-password', { token, newPassword: pw }); setDone(true); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-6 text-2xl font-black">تعیین رمز جدید</h1>
      {done ? (
        <div className="space-y-4">
          <p className="rounded-2xl bg-green-50 px-5 py-4 text-sm text-green-800">رمز عبور تغییر کرد.</p>
          <Link to="/login" className="inline-block rounded-2xl bg-brand px-8 py-3 font-bold text-white">ورود</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div><label className="mb-1.5 block text-sm text-gray-600">رمز جدید (حداقل ۸ کاراکتر)</label>
            <input required autoFocus type="password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} className={field} /></div>
          <div><label className="mb-1.5 block text-sm text-gray-600">تکرار رمز</label>
            <input required type="password" minLength={8} value={pw2} onChange={(e) => setPw2(e.target.value)} className={field} /></div>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error} {error.includes('منقضی') && <Link to="/forgot-password" className="underline">درخواست لینک جدید</Link>}</p>}
          <button disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 font-bold text-white disabled:opacity-50">{busy ? 'لطفاً صبر کنید…' : 'ذخیره رمز جدید'}</button>
        </form>
      )}
    </div>
  );
}
