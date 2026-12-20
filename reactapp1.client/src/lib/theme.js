// تبدیل رنگ و ساخت رنگ برند (تیره‌تر از رنگ اصلی) برای کنتراست مناسب متن سفید روی دکمه‌ها.
export const DEFAULT_COLORS = { primaryColor: '#FFCED8', secondaryColor: '#FFF4DE', accentColor: '#FFE8C4' };

export function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  h = Math.round((h * 60 + 360) % 360);
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export const isHex = (v) => /^#[0-9a-fA-F]{6}$/.test(v ?? '');

export function brandFrom(primary) {
  const { h, s } = hexToHsl(primary);
  return `hsl(${h} ${Math.min(Math.max(s, 40), 65)}% 38%)`;
}

// نوشتن رنگ‌ها روی :root؛ فقط مقدارهای معتبر اعمال می‌شوند.
export function applyTheme(el, s) {
  const p = isHex(s.primaryColor) ? s.primaryColor : DEFAULT_COLORS.primaryColor;
  const sec = isHex(s.secondaryColor) ? s.secondaryColor : DEFAULT_COLORS.secondaryColor;
  const acc = isHex(s.accentColor) ? s.accentColor : DEFAULT_COLORS.accentColor;
  el.style.setProperty('--color-primary', p);
  el.style.setProperty('--color-secondary', sec);
  el.style.setProperty('--color-accent', acc);
  el.style.setProperty('--color-brand', brandFrom(p));
}
