import { useRef, useState } from 'react';
import api from '../api/client';
import { errMsg } from '../lib/errors';

// آپلود تصویر به سرور (JPG/PNG/WebP/GIF تا ۳ مگابایت). urls آرایه‌ی آدرس‌هاست؛ اولی تصویر اصلی.
export default function ImageUploader({ urls, onChange, multiple = true }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const upload = async (files) => {
    setError(''); setBusy(true);
    try {
      const added = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        const { data } = await api.post('/admin/uploads', fd, { timeout: 60000 });
        added.push(data.url);
      }
      onChange(multiple ? [...urls, ...added] : added.slice(0, 1));
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const remove = (i) => onChange(urls.filter((_, k) => k !== i));
  const makeMain = (i) => onChange([urls[i], ...urls.filter((_, k) => k !== i)]);

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {urls.map((u, i) => (
          <div key={u + i} className="group relative h-24 w-24 overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
            <img src={u} alt="" className="h-full w-full object-cover" />
            {i === 0 && multiple && <span className="absolute right-1 top-1 rounded-full bg-brand px-2 text-[10px] text-white">اصلی</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 px-1.5 py-1 text-[11px] text-white opacity-0 transition group-hover:opacity-100">
              {multiple && i !== 0 ? <button type="button" onClick={() => makeMain(i)}>اصلی</button> : <span />}
              <button type="button" onClick={() => remove(i)}>حذف</button>
            </div>
          </div>
        ))}
        {(multiple || urls.length === 0) && (
          <button type="button" disabled={busy} onClick={() => input.current?.click()}
            className="flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 text-center text-xs text-gray-500 hover:border-brand hover:text-brand disabled:opacity-50">
            {busy ? 'در حال آپلود…' : '+ افزودن تصویر'}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple={multiple} hidden
        onChange={(e) => e.target.files?.length && upload([...e.target.files])} />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
