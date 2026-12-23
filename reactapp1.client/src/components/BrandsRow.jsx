import { Link } from 'react-router-dom';
import useApi from '../hooks/useApi';
import SectionTitle from './SectionTitle';

export default function BrandsRow({ title, accent }) {
  const { data } = useApi('/brands');
  if (!data || data.length === 0) return null;
  return (
    <section className="mx-auto mt-16 max-w-[1440px] px-4 md:px-6">
      <SectionTitle plain={title} accent={accent} bg="Brands" />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {data.map((b) => (
          <Link key={b.id} to={`/shop?brand=${b.slug}`} className="flex h-24 items-center justify-center rounded-2xl bg-white p-4 text-center shadow-[0_8px_24px_rgba(0,0,0,.06)] transition hover:-translate-y-1">
            {b.logoUrl ? <img src={b.logoUrl} alt={b.name} loading="lazy" className="max-h-full max-w-full object-contain" /> : <span className="font-bold">{b.name}</span>}
          </Link>
        ))}
      </div>
    </section>
  );
}
