/*
 * تبدیل مقدار پیکربندی‌شده یک راه ارتباطی به پیوند و متن قابل نمایش.
 * منطق خالص و بدون DOM است تا جداگانه تست شود.
 * خروجی null یعنی «تنظیم نشده یا نامعتبر»؛ در این حالت هرگز پیوند ساخته نمی‌شود.
 */
(function (ZO) {
  const { safeUrl } = ZO.utils.validation;
  const HANDLE = /^[A-Za-z][A-Za-z0-9_]{4,31}$/; // نام کاربری تلگرام
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE = /^\+?[0-9][0-9\s-]{5,18}[0-9]$/;
  const TELEGRAM_HOSTS = ['t.me', 'telegram.me'];

  function telegram(raw) {
    const text = raw.replace(/^@/, '');
    if (HANDLE.test(text)) return { href: `https://t.me/${text}`, display: `@${text}`, copy: `@${text}`, external: true };
    const url = safeUrl(/^(t|telegram)\.me\//i.test(raw) ? `https://${raw}` : raw);
    if (!url) return null;
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !TELEGRAM_HOSTS.includes(parsed.hostname) || parsed.pathname.length < 2) return null;
    const first = parsed.pathname.split('/')[1];
    const display = parsed.pathname.split('/').filter(Boolean).length === 1 && HANDLE.test(first) ? `@${first}` : `${parsed.hostname}${parsed.pathname.replace(/\/$/, '')}`;
    return { href: parsed.href, display, copy: parsed.href, external: true };
  }

  function email(raw) {
    return EMAIL.test(raw) ? { href: `mailto:${raw}`, display: raw, copy: raw, external: false } : null;
  }

  const digits = (text) => text.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

  function phone(input) {
    const raw = digits(input);
    if (!PHONE.test(raw)) return null;
    return { href: `tel:${raw.replace(/[\s-]/g, '')}`, display: raw, copy: raw, external: false };
  }

  function url(raw) {
    const href = safeUrl(raw);
    if (!href) return null;
    const parsed = new URL(href);
    return { href, display: `${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`, copy: href, external: true };
  }

  const RESOLVERS = { telegram, email, phone, url };

  /** @returns {{href:string, display:string, copy:string, external:boolean}|null} */
  function resolve(contact) {
    const resolver = RESOLVERS[contact?.type];
    const raw = String(contact?.value ?? '').trim(); // حروف کوچک/بزرگ حفظ می‌شود
    if (!resolver || !raw) return null;
    return resolver(raw);
  }

  ZO.utils.contacts = { resolve };
})(globalThis.ZO);
