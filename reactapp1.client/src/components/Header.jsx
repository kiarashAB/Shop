import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { useCart } from '../context/CartContext';
import { isStaff } from '../lib/roles';
import { CartIcon, SearchIcon, UserIcon } from './Icons';

export default function Header() {
  const { data: categories } = useApi('/categories');
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const location = useLocation();
  useEffect(() => { setMenu(false); }, [location.pathname, location.search]);
  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menu]);
  const navigate = useNavigate();
  const { user, logout, isCustomer } = useAuth();
  const { count } = useCart();
  const { site } = useSite() ?? {};

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/shop?search=${encodeURIComponent(q.trim())}`);
  };

  const navClass = ({ isActive }) => `whitespace-nowrap hover:text-brand ${isActive ? 'text-brand' : ''}`;

  return (
    <header className="sticky top-0 z-40 border-b border-primary bg-[color-mix(in_srgb,var(--color-primary)_40%,white)] backdrop-blur">
    <div className="mx-auto max-w-[1440px] px-4 pt-1 md:px-6">
      <div className="flex items-center gap-3 py-3 md:gap-6">
        <button type="button" onClick={() => setMenu(true)} aria-label="باز کردن منو" className="flex h-11 w-11 items-center justify-center rounded-xl text-2xl md:hidden">☰</button>
        <Link to="/" className="border-b border-navy pb-0.5 text-2xl font-light tracking-wide whitespace-nowrap md:text-3xl">
          {site?.logoUrl ? <img src={site.logoUrl} alt={site.siteName} className="h-10 w-auto" /> : (site?.siteName ?? 'گلرخ')}
        </Link>
        <form onSubmit={submit} className="hidden h-12 flex-1 md:flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 shadow-sm">
          <SearchIcon className="text-gray-400" />
          <input
            value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی محصولات…"
            className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
          />
        </form>
        <div className="mr-auto flex items-center gap-4 text-sm md:mr-0 md:gap-5">
          {user ? (
            <div className="hidden items-center gap-4 md:flex">
              <Link to={isCustomer ? '/account' : isStaff(user) ? '/admin' : '/login'} className="flex items-center gap-2 hover:text-brand whitespace-nowrap">
                <UserIcon /> {isStaff(user) ? 'پنل مدیریت' : user.fullName}
              </Link>
              <button onClick={async () => { await logout(); navigate('/'); }} className="text-gray-500 hover:text-brand">خروج</button>
            </div>
          ) : (
            <Link to="/login" className="flex items-center gap-2 hover:text-brand whitespace-nowrap" aria-label="ورود"><UserIcon /> <span className="hidden md:inline">ورود/ثبت‌نام</span></Link>
          )}
          <Link to="/cart" className="relative flex items-center gap-2 hover:text-brand whitespace-nowrap" aria-label="سبد خرید">
            <CartIcon /> <span className="hidden md:inline">سبد خرید</span>
            {count > 0 && (
              <span className="absolute -top-2 right-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] text-white">
                {count.toLocaleString('fa-IR')}
              </span>
            )}
          </Link>
        </div>
      </div>

      <nav className="hidden items-center gap-8 py-4 text-[15px] md:flex">
        <NavLink to="/" end className={navClass}>صفحه اصلی</NavLink>
        {categories?.filter((c) => !c.parentId).map((c) => (
          <NavLink key={c.id} to={`/shop?category=${c.slug}`} className={navClass}>{c.name}</NavLink>
        ))}
        <Link to="/shop?discounted=true" className="mr-auto rounded-xl bg-red-50 px-4 py-2 text-sm text-brand whitespace-nowrap">پیشنهاد ویژه</Link>
      </nav>
    </div>

    {menu && (
      <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="منوی سایت">
        <div className="absolute inset-0 bg-black/40" onClick={() => setMenu(false)} />
        <div className="absolute right-0 top-0 flex h-full w-[85%] max-w-sm flex-col overflow-y-auto bg-white p-5 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xl font-bold">{site?.siteName ?? 'گلرخ'}</span>
            <button type="button" onClick={() => setMenu(false)} aria-label="بستن منو" className="flex h-10 w-10 items-center justify-center rounded-xl text-xl">✕</button>
          </div>
          <form onSubmit={(e) => { submit(e); setMenu(false); }} className="mb-4 flex h-11 items-center gap-2 rounded-2xl border border-gray-200 px-4">
            <SearchIcon className="text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی محصولات…" className="h-full flex-1 bg-transparent text-sm outline-none" />
          </form>
          <nav className="flex flex-col text-[15px]">
            <NavLink to="/" end className="border-b border-gray-100 py-3">صفحه اصلی</NavLink>
            {categories?.filter((c) => !c.parentId).map((c) => (
              <NavLink key={c.id} to={`/shop?category=${c.slug}`} className="border-b border-gray-100 py-3">{c.name}</NavLink>
            ))}
            <Link to="/shop?discounted=true" className="mt-3 rounded-xl bg-primary px-4 py-3 text-center text-brand">پیشنهاد ویژه</Link>
          </nav>
          <div className="mt-auto space-y-2 border-t border-gray-100 pt-4 text-sm">
            {user ? (
              <>
                <Link to={isCustomer ? '/account' : isStaff(user) ? '/admin' : '/login'} className="block py-2">{isStaff(user) ? 'پنل مدیریت' : `حساب من (${user.fullName})`}</Link>
                <button type="button" onClick={async () => { await logout(); setMenu(false); navigate('/'); }} className="block py-2 text-gray-500">خروج</button>
              </>
            ) : <Link to="/login" className="block py-2">ورود / ثبت‌نام</Link>}
            <Link to="/cart" className="block py-2">سبد خرید{count > 0 ? ` (${count.toLocaleString('fa-IR')})` : ''}</Link>
          </div>
        </div>
      </div>
    )}
    </header>
  );
}
