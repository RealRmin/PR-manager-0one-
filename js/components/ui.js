(function (ZO) {
  const { h, format } = ZO.utils;
  const C = ZO.data.constants;
  const { ui } = ZO;

  /** دکمه یا پیوندِ دکمه‌ای. با href پیوند ساخته می‌شود. */
  ui.btn = function btn(label, { variant = '', sm = false, lg = false, icon, iconOnly = false, href, type = 'button', onClick, key, disabled, pressed } = {}) {
    const cls = ['btn', variant && `btn--${variant}`, sm && 'btn--sm', lg && 'btn--lg', iconOnly && 'btn--icon'].filter(Boolean).join(' ');
    const props = { class: cls, onClick, 'data-key': key, 'aria-label': iconOnly ? label : null, title: iconOnly ? label : null, 'aria-pressed': pressed == null ? null : String(pressed) };
    const content = [icon && ui.icon(icon), !iconOnly && label];
    return href ? h('a', { ...props, href }, content) : h('button', { ...props, type, disabled }, content);
  };

  /** اجرای یک عملیات سرویس با نمایش خطا، پیام موفقیت و تازه‌سازی صفحه */
  ui.run = async function run(action, success) {
    try {
      await action();
      if (success) ui.toast(success);
      await ZO.app.refresh();
      return true;
    } catch (error) {
      ui.toast(error.message, 'danger');
      return false;
    }
  };

  const LOGO = 'assets/brand/zero-one-logo.svg';

  /** لوگوی رسمی بدون تغییر (نسبت ۶۸×۷۳) */
  ui.logo = (className = 'brand__logo', alt = '') => h('img', { class: className, src: LOGO, alt, width: 68, height: 73 });

  ui.brand = (href = '#/') => h('a', { class: 'brand', href, 'aria-label': 'ZERO ONE PROJECTS - صفحه اصلی' },
    ui.logo('brand__logo', 'لوگوی ZERO ONE'),
    h('span', { class: 'brand__text' }, h('span', { class: 'brand__name' }, 'ZERO ONE'), h('span', { class: 'brand__sub' }, 'PROJECTS')));

  ui.logoTile = (small = false) => h('span', { class: `logo-tile${small ? ' logo-tile--sm' : ''}` }, ui.logo('logo-tile__img', 'لوگوی ZERO ONE'));

  /** پیوند به وب‌سایت رسمی ZERO ONE */
  ui.reference = (compact = false) => h('a', { class: `reference${compact ? ' reference--compact' : ''}`, href: 'https://0onehub.ir/', target: '_blank', rel: 'noopener noreferrer' },
    ui.logoTile(true),
    h('span', { class: 'reference__text' }, h('strong', null, 'مرجع: وب‌سایت رسمی ', h('bdi', null, 'ZERO ONE')), h('span', { class: 'ltr' }, '0onehub.ir')),
    ui.icon('external'));

  /** جلد موقت برندشده؛ اگر داده تصویر داشته باشد همان نمایش داده می‌شود */
  const COVER_ICONS = { web: 'globe', mobile: 'kanban', ai: 'activity', design: 'layers', iot: 'target', game: 'trophy', education: 'file', portfolio: 'briefcase' };
  ui.cover = (kind, { image, wide = false, label = '' } = {}) => {
    const cls = `cover cover--${kind}${wide ? ' cover--wide' : ''}`;
    if (image) return h('img', { class: cls, src: image, alt: label, loading: 'lazy' });
    return h('div', { class: cls, role: label ? 'img' : null, 'aria-label': label || null }, ui.icon(COVER_ICONS[kind] || 'folder'));
  };

  ui.avatar = (user, size = '') => h('span', { class: `avatar${size ? ` avatar--${size}` : ''}`, 'aria-hidden': 'true', title: user?.name }, format.initials(user?.name));

  ui.person = (user, sub) => h('div', { class: 'person' }, ui.avatar(user),
    h('div', null, h('a', { href: `#/people/${user.id}` }, user.name), h('div', { class: 'small muted' }, sub ?? user.title)));

  ui.badge = (text, tone = '') => h('span', { class: `badge${tone ? ` badge--${tone}` : ''}` }, text);
  ui.statusBadge = (status) => ui.badge(...C.projectStatus[status]);
  ui.availability = (value) => ui.badge(...C.availability[value]);
  ui.priority = (value) => ui.badge(`اولویت ${C.priorities[value][0]}`, C.priorities[value][1]);
  ui.chips = (items) => h('div', { class: 'chips' }, items.map((t) => h('span', { class: 'chip' }, h('bdi', null, t))));

  ui.progress = (value, label = 'پیشرفت') => h('div', { class: 'progress' },
    h('progress', { max: 100, value: String(value), 'aria-label': label }), h('span', { class: 'small muted' }, format.percent(value)));

  // tag: برای حالتی که کل صفحه است 'h1' بدهید
  ui.empty = (title, text, action, tag = 'h3') => h('div', { class: 'empty' }, ui.icon('inbox'), h(tag, null, title), text && h('p', null, text), action);
  ui.stat = (label, value, icon = 'trend') => h('div', { class: 'card stat' },
    h('span', { class: 'stat__icon' }, ui.icon(icon)),
    h('div', null, h('strong', null, format.num(value)), h('span', { class: 'muted' }, label)));

  const CARD_ICONS = { 'پروژه‌های فعال': 'rocket', 'وظایف در انتظار': 'task', 'فعالیت‌های اخیر': 'activity', 'اعلان‌ها': 'bell', 'پیام‌ها': 'chat',
    'درباره پروژه': 'info', 'هدف‌ها': 'target', 'پیشرفت': 'trend', 'تیم': 'users', 'مالک': 'user', 'اعضای تیم': 'users', 'به‌روزرسانی‌ها': 'flag',
    'درخواست‌های همکاری': 'handshake', 'سابقه پروژه': 'folder', 'مهارت‌ها': 'layers', 'تخصص': 'trophy', 'پیوندها': 'link', 'همکاری‌ها': 'handshake' };
  ui.card = (title, ...children) => h('section', { class: 'card stack stack--sm' },
    title && h('div', { class: 'card__head' }, ui.icon(CARD_ICONS[title] || 'layers'), h('h2', null, title)), children);
  ui.section = (title, action, ...children) => h('section', { class: 'stack' },
    h('div', { class: 'row row--between' }, h('h2', null, title), action), children);

  ui.pageHead = (title, subtitle, ...actions) => h('header', { class: 'page-head' },
    h('div', null, h('h1', null, title), subtitle && h('p', { class: 'muted' }, subtitle)),
    actions.length ? h('div', { class: 'row' }, actions) : null);

  ui.tabs = (items, current, label) => h('nav', { class: 'tabs', 'aria-label': label },
    items.map(([key, text, href]) => h('a', { href, 'aria-current': key === current ? 'page' : null }, text)));

  ui.list = (items, emptyText) => (items.length ? h('ul', { class: 'list' }, items) : h('p', { class: 'muted' }, emptyText));
})(globalThis.ZO);
