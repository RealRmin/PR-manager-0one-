(function (ZO) {
  const number = new Intl.NumberFormat('fa-IR');
  const dateFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric' });
  const dateTimeFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const relativeFmt = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });

  const pad = (n) => String(n).padStart(2, '0');

  /** تاریخ محلی به شکل YYYY-MM-DD (بدون خطای منطقه زمانی) */
  const dayKey = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  const parse = (value) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date(value);
  };

  /** یکسان‌سازی متن برای جست‌وجوی فارسی: ی/ک عربی، نیم‌فاصله و ارقام */
  const normalize = (text) => String(text ?? '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  function relative(iso, now = Date.now()) {
    const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
    const abs = Math.abs(seconds);
    if (abs < 60) return 'همین حالا';
    if (abs < 3600) return relativeFmt.format(Math.round(seconds / 60), 'minute');
    if (abs < 86400) return relativeFmt.format(Math.round(seconds / 3600), 'hour');
    if (abs < 86400 * 30) return relativeFmt.format(Math.round(seconds / 86400), 'day');
    return dateFmt.format(new Date(iso));
  }

  ZO.utils.format = {
    num: (n) => number.format(n),
    percent: (n) => `${number.format(n)}٪`,
    date: (value) => (value ? dateFmt.format(parse(value)) : '—'),
    dateTime: (value) => dateTimeFmt.format(parse(value)),
    relative,
    dayKey,
    normalize,
    initials: (name) => String(name || '؟').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('\u200c'),
    isOverdue: (due, today = dayKey()) => Boolean(due) && due < today,
  };
})(globalThis.ZO);
