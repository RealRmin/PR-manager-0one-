(function (ZO) {
  const toFa = (n) => new Intl.NumberFormat('fa-IR').format(n);
  const isEmpty = (v) => v == null || v === false || (Array.isArray(v) ? v.length === 0 : String(v).trim() === '');

  /** فقط آدرس‌های http/https مجازند (جلوگیری از javascript: و مشابه) */
  function safeUrl(value) {
    try {
      const url = new URL(String(value).trim());
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }

  const rules = {
    required: (v) => (isEmpty(v) ? 'این مورد را وارد کنید.' : ''),
    email: (v) => (isEmpty(v) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'نشانی ایمیل معتبر نیست.'),
    username: (v) => (isEmpty(v) || /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/.test(v) ? '' : 'نام کاربری ۳ تا ۲۰ نویسه انگلیسی، عدد یا _ و با حرف شروع شود.'),
    url: (v) => (isEmpty(v) || safeUrl(v) ? '' : 'نشانی باید با http:// یا https:// شروع شود.'),
    accepted: (v) => (v ? '' : 'برای ادامه باید این گزینه را تأیید کنید.'),
    min: (n) => (v) => (!isEmpty(v) && String(v).trim().length < n ? `حداقل ${toFa(n)} نویسه وارد کنید.` : ''),
    max: (n) => (v) => (String(v ?? '').length > n ? `حداکثر ${toFa(n)} نویسه مجاز است.` : ''),
    match: (other, message) => (v, all) => (v === all[other] ? '' : message),
  };

  /** schema: { field: [rule, ...] } → { field: اولین پیام خطا } */
  function validate(values, schema) {
    const errors = {};
    for (const [field, list] of Object.entries(schema)) {
      for (const rule of list) {
        const message = rule(values[field], values);
        if (message) { errors[field] = message; break; }
      }
    }
    return errors;
  }

  ZO.utils.validation = { rules, validate, safeUrl };
})(globalThis.ZO);
