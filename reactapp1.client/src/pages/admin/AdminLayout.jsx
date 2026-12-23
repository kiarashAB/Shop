import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABEL, can } from '../../lib/roles';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = [
    ['/admin', 'پیشخوان', true, true],
    ['/admin/orders', 'سفارش‌ها', false, can(user, 'ordersView')],
    ['/admin/products', 'محصولات', false, can(user, 'catalogView')],
    ['/admin/categories', 'دسته‌ها و برندها', false, can(user, 'catalogEdit')],
    ['/admin/discounts', 'کدهای تخفیف', false, can(user, 'discounts')],
    ['/admin/stock', 'موجودی و کاردکس', false, can(user, 'stockFinance')],
    ['/admin/purchases', 'خرید و رسید انبار', false, can(user, 'stockFinance')],
    ['/admin/parties', 'طرف‌حساب‌ها', false, can(user, 'people')],
    ['/admin/home', 'صفحهٔ اصلی', false, can(user, 'content')],
    ['/admin/banners', 'بنرها', false, can(user, 'content')],
    ['/admin/faqs', 'سؤالات متداول', false, can(user, 'content')],
    ['/admin/requests', 'درخواست‌های مشاوره', false, can(user, 'people')],
    ['/admin/shipping', 'روش‌های ارسال', false, can(user, 'settings')],
    ['/admin/users', 'کاربران', false, can(user, 'settings')],
    ['/admin/settings', 'تنظیمات سایت', false, can(user, 'settings')],
  ].filter((i) => i[3]);
  const cls = ({ isActive }) => `block rounded-xl px-4 py-2.5 text-sm ${isActive ? 'bg-brand text-white' : 'text-gray-600 hover:bg-gray-100'}`;

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-6 py-8 md:grid-cols-[230px_1fr]">
      <aside className="h-fit rounded-3xl bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <div className="mb-4 border-b border-gray-100 px-2 pb-4">
          <div className="font-bold">{user.fullName}</div>
          <div className="text-xs text-gray-500">{ROLE_LABEL[user.role] ?? user.role}</div>
        </div>
        <nav className="space-y-1">
          {items.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className={cls}>{label}</NavLink>)}
        </nav>
        <div className="mt-4 space-y-1 border-t border-gray-100 pt-4 text-sm">
          <Link to="/" className="block rounded-xl px-4 py-2 text-gray-500 hover:bg-gray-100">مشاهده فروشگاه</Link>
          <button onClick={async () => { await logout(); navigate('/'); }} className="block w-full rounded-xl px-4 py-2 text-start text-gray-500 hover:bg-gray-100">خروج</button>
        </div>
      </aside>
      <section className="min-w-0"><Outlet /></section>
    </div>
  );
}
