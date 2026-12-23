import { useState } from 'react';
import useApi from '../hooks/useApi';
import SectionTitle from './SectionTitle';

export default function FaqSection({ title, accent }) {
  const { data } = useApi('/faqs');
  const [open, setOpen] = useState(null);
  if (!data || data.length === 0) return null;
  return (
    <section className="mx-auto mt-16 max-w-3xl px-4 md:px-6">
      <SectionTitle plain={title} accent={accent} bg="FAQ" />
      <div className="mt-8 space-y-3">
        {data.map((f) => (
          <div key={f.id} className="rounded-2xl bg-white shadow-[0_8px_24px_rgba(0,0,0,.06)]">
            <button type="button" aria-expanded={open === f.id} onClick={() => setOpen(open === f.id ? null : f.id)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start font-medium">
              {f.question}<span aria-hidden className="text-brand">{open === f.id ? '−' : '+'}</span>
            </button>
            {open === f.id && <p className="whitespace-pre-line px-5 pb-5 text-sm leading-7 text-gray-600">{f.answer}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
