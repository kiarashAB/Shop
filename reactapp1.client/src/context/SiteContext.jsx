import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { applyTheme } from '../lib/theme';

const SiteContext = createContext(null);
export const useSite = () => useContext(SiteContext);

// تنظیمات عمومی سایت از API (نام، لوگو، تماس، فوتر، رنگ‌ها). اگر API در دسترس نباشد، سایت با پیش‌فرض‌های CSS کار می‌کند.
export function SiteProvider({ children }) {
  const [site, setSite] = useState(null);

  const reload = useCallback(async () => {
    try {
      const { data } = await api.get('/site-settings');
      setSite(data);
    } catch { /* بدون تنظیمات: فوتر پنهان و رنگ‌های پیش‌فرض */ }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    if (!site) return;
    applyTheme(document.documentElement, site);
    if (site.faviconUrl) {
      let link = document.querySelector('link[rel="icon"]');
      if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
      link.type = ''; link.href = site.faviconUrl;
    }
  }, [site]);

  const value = useMemo(() => ({ site, reload }), [site, reload]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}
