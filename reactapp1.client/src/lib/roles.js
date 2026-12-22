// هم‌خوان با AppRoles در سرور. سرور همیشه مرجع نهایی دسترسی است؛ این فقط برای نمایش/پنهان کردن منو است.
export const STAFF_ROLES = ['SuperAdmin', 'Admin', 'ProductManager', 'OrderManager', 'InventoryManager', 'Accountant', 'Support', 'ContentManager'];
export const ROLE_GROUPS = {
  catalogView: ['SuperAdmin', 'Admin', 'ProductManager', 'InventoryManager', 'Accountant'],
  catalogEdit: ['SuperAdmin', 'Admin', 'ProductManager'],
  ordersView: ['SuperAdmin', 'Admin', 'OrderManager', 'Accountant', 'Support'],
  ordersEdit: ['SuperAdmin', 'Admin', 'OrderManager'],
  payments: ['SuperAdmin', 'Admin', 'OrderManager', 'Accountant'],
  discounts: ['SuperAdmin', 'Admin', 'OrderManager'],
  settings: ['SuperAdmin', 'Admin'],
  content: ['SuperAdmin', 'Admin', 'ContentManager'],
  stock: ['SuperAdmin', 'Admin', 'InventoryManager'],
  stockFinance: ['SuperAdmin', 'Admin', 'InventoryManager', 'Accountant'],
  finance: ['SuperAdmin', 'Admin', 'Accountant'],
  people: ['SuperAdmin', 'Admin', 'Accountant', 'OrderManager', 'Support', 'InventoryManager'],
};
export const can = (user, group) => !!user && ROLE_GROUPS[group].includes(user.role);
export const isStaff = (user) => !!user && STAFF_ROLES.includes(user.role);
export const ROLE_LABEL = {
  SuperAdmin: 'مدیر ارشد', Admin: 'مدیر', ProductManager: 'مدیر محصولات', OrderManager: 'مدیر سفارش‌ها',
  InventoryManager: 'مسئول انبار', Accountant: 'حسابدار', Support: 'پشتیبان', ContentManager: 'مدیر محتوا',
};
