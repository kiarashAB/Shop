import { Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Header from './components/Header';
import RequireCustomer from './components/RequireCustomer';
import RequireStaff from './components/RequireStaff';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SiteProvider } from './context/SiteContext';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import ForgotPassword from './pages/ForgotPassword';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import ProductDetail from './pages/ProductDetail';
import ResetPassword from './pages/ResetPassword';
import Shop from './pages/Shop';
import AccountLayout from './pages/account/AccountLayout';
import Addresses from './pages/account/Addresses';
import Dashboard from './pages/account/Dashboard';
import OrderDetail from './pages/account/OrderDetail';
import Orders from './pages/account/Orders';
import Profile from './pages/account/Profile';
import AdminBanners from './pages/admin/AdminBanners';
import AdminFaqs from './pages/admin/AdminFaqs';
import AdminRequests from './pages/admin/AdminRequests';
import AdminHome from './pages/admin/AdminHome';
import AdminCategories from './pages/admin/AdminCategories';
import AdminParties from './pages/admin/AdminParties';
import AdminPurchases from './pages/admin/AdminPurchases';
import AdminSettings from './pages/admin/AdminSettings';
import AdminShipping from './pages/admin/AdminShipping';
import AdminStock from './pages/admin/AdminStock';
import AdminUsers from './pages/admin/AdminUsers';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminDiscounts from './pages/admin/AdminDiscounts';
import AdminInvoice from './pages/admin/AdminInvoice';
import AdminLayout from './pages/admin/AdminLayout';
import AdminOrderDetail from './pages/admin/AdminOrderDetail';
import AdminOrders from './pages/admin/AdminOrders';
import AdminProductForm from './pages/admin/AdminProductForm';
import AdminProducts from './pages/admin/AdminProducts';

export default function App() {
  return (
    <SiteProvider>
    <AuthProvider>
      <CartProvider>
        <div className="min-h-screen">
          <Header />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/product/:slug" element={<ProductDetail />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/checkout" element={<RequireCustomer><Checkout /></RequireCustomer>} />
              <Route path="/account" element={<RequireCustomer><AccountLayout /></RequireCustomer>}>
                <Route index element={<Dashboard />} />
                <Route path="orders" element={<Orders />} />
                <Route path="orders/:id" element={<OrderDetail />} />
                <Route path="addresses" element={<Addresses />} />
                <Route path="profile" element={<Profile />} />
              </Route>
              <Route path="/admin" element={<RequireStaff><AdminLayout /></RequireStaff>}>
                <Route index element={<AdminDashboard />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="orders/:id" element={<AdminOrderDetail />} />
                <Route path="orders/:id/invoice" element={<AdminInvoice />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="products/new" element={<AdminProductForm />} />
                <Route path="products/:id" element={<AdminProductForm />} />
                <Route path="discounts" element={<AdminDiscounts />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="stock" element={<AdminStock />} />
                <Route path="purchases" element={<AdminPurchases />} />
                <Route path="parties" element={<AdminParties />} />
                <Route path="shipping" element={<AdminShipping />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="home" element={<AdminHome />} />
                <Route path="banners" element={<AdminBanners />} />
                <Route path="faqs" element={<AdminFaqs />} />
                <Route path="requests" element={<AdminRequests />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </CartProvider>
    </AuthProvider>
    </SiteProvider>
  );
}
