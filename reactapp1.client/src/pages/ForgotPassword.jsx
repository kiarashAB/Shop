import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import useTitle from '../hooks/useTitle';
import { errMsg } from '../lib/errors';

const field = 'w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-brand';

export default function ForgotPassword() {
  useTitle('بازیابی رمز عبور');
  const [phone, setPhone] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { const { data } = await api.post('/auth/forgot-password', { identifier: phone }); setDone(data.message); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-2 text-2xl font-black">بازیابی رمز عبور</h1>
      <p className="mb-6 text-sm text-gray-500">شماره موبایل حساب‌تان را وارد کنید. اگر ایمیلی برای حساب ثبت شده باشد، لینک تعیین رمز جدید به آن ارسال می‌شود.</p>
      {done ? (
        <div className="space-y-4">
          <p className="rounded-2xl bg-green-50 px-5 py-4 text-sm leading-7 text-green-800">{done}</p>
          <Link to="/login" className="text-sm text-brand">بازگشت به ورود</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div><label className="mb-1.5 block text-sm text-gray-600">شماره موبایل</label>
            <input required autoFocus inputMode="tel" placeholder="09123456789" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} /></div>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
          <button disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 font-bold text-white disabled:opacity-50">{busy ? 'لطفاً صبر کنید…' : 'ارسال لینک بازیابی'}</button>
          <p className="text-center text-sm"><Link to="/login" className="text-gray-500 hover:text-brand">بازگشت به ورود</Link></p>
        </form>
      )}
    </div>
  );
}
