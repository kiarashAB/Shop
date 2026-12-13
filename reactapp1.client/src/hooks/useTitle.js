import { useEffect } from 'react';

const BASE = 'گلرخ | فروشگاه اینترنتی لوازم آرایشی';

// عنوان و توضیح صفحه برای تب مرورگر و سئو (متا با JavaScript تنظیم می‌شود).
export default function useTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | گلرخ` : BASE;
    if (description) {
      let m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
      m.content = description;
    }
  }, [title, description]);
}
