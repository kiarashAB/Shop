import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isStaff } from '../lib/roles';

// پنل مدیریت: فقط کارکنان. دسترسی واقعی را سرور با نقش کوکی کنترل می‌کند.
export default function RequireStaff({ children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <p className="py-32 text-center text-gray-400">در حال بارگذاری…</p>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (!isStaff(user)) {
    return (
      <div className="mx-auto max-w-xl py-24 text-center">
        <p className="text-gray-600">دسترسی به پنل مدیریت برای این حساب مجاز نیست.</p>
        <Link to="/" className="mt-6 inline-block rounded-xl bg-brand px-6 py-3 text-white">بازگشت به فروشگاه</Link>
      </div>
    );
  }
  return children;
}
