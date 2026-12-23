import { Link } from 'react-router-dom';
import CategoryGrid from '../components/CategoryGrid';
import HeroSlider from '../components/HeroSlider';
import ProductCard from '../components/ProductCard';
import PromoCards from '../components/PromoCards';
import SectionTitle from '../components/SectionTitle';
import StoryRow from '../components/StoryRow';
import BrandsRow from '../components/BrandsRow';
import FaqSection from '../components/FaqSection';
import ConsultSection from '../components/ConsultSection';
import useApi from '../hooks/useApi';
import useTitle from '../hooks/useTitle';
import { ArrowLeft } from '../components/Icons';

// اگر API بخش‌ها در دسترس نباشد، همین ترتیب پیش‌فرض نمایش داده می‌شود.
const FALLBACK = [
  { key: 'stories', title: 'تازه‌های فروشگاه', limit: 12 }, { key: 'hero' }, { key: 'promo' },
  { key: 'categories', title: 'دسته‌بندی', accent: 'محصولات' },
  { key: 'bestsellers', title: 'پرفروش‌ترین', accent: 'محصولات', limit: 8 },
  { key: 'newest', title: 'جدیدترین', accent: 'محصولات', limit: 8 },
  { key: 'discounted', title: 'محصولات', accent: 'تخفیف‌دار', limit: 8 },
];

const BG = { bestsellers: 'Best sellers', newest: 'New arrivals', discounted: 'Offers', featured: 'Featured', categories: 'Categories' };
const QUERY = {
  bestsellers: { sort: 'best' },
  newest: { sort: 'new' },
  discounted: { discounted: true, sort: 'new' },
};
const LINK = { bestsellers: '/shop?sort=best', newest: '/shop?sort=new', discounted: '/shop?discounted=true', featured: '/shop' };

function ProductSection({ section }) {
  const ids = section.productIds ?? [];
  const featured = section.key === 'featured';
  const listing = useApi(featured ? null : '/products', { ...QUERY[section.key], pageSize: section.limit ?? 8 });
  const picked = useApi(featured && ids.length ? '/products-by-ids' : null, { ids: ids.join(',') });
  const items = (featured ? picked.data?.items : listing.data?.items) ?? [];
  const loading = featured ? picked.loading : listing.loading;
  if (!loading && items.length === 0) return null;

  return (
    <section className="mx-auto mt-16 max-w-[1440px] px-6">
      <SectionTitle
        plain={section.title} accent={section.accent} bg={BG[section.key]}
        action={<Link to={LINK[section.key] ?? '/shop'} className="mb-1 flex items-center gap-2 rounded-lg border border-brand px-4 py-2 text-sm text-brand">مشاهده و خرید <ArrowLeft /></Link>}
      />
      {section.description && <p className="mt-4 text-sm text-gray-600">{section.description}</p>}
      <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </section>
  );
}

function Section({ s }) {
  switch (s.key) {
    case 'stories': return <StoryRow title={s.title} limit={s.limit} />;
    case 'hero': return <HeroSlider />;
    case 'promo': return <PromoCards />;
    case 'categories': return <CategoryGrid title={s.title} accent={s.accent} />;
    case 'brands': return <BrandsRow title={s.title} accent={s.accent} />;
    case 'faq': return <FaqSection title={s.title} accent={s.accent} />;
    case 'consult': return <ConsultSection title={s.title} description={s.description} />;
    case 'bestsellers': case 'newest': case 'discounted': case 'featured': return <ProductSection section={s} />;
    default: return null;
  }
}

export default function Home() {
  useTitle(null);
  const { data, error } = useApi('/home-sections');
  const sections = Array.isArray(data) ? data : error ? FALLBACK : null;
  if (!sections) return <div className="py-40" />;
  return <>{sections.map((s) => <Section key={s.key} s={s} />)}</>;
}
