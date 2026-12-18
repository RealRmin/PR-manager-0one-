(function (ZO) {
  const { h, format } = ZO.utils;
  const { ui } = ZO;

  const NAV = [
    ['dashboard', 'داشبورد', 'grid'], ['projects', 'پروژه‌ها', 'folder'], ['people', 'افراد', 'users'],
    ['portfolio', 'نمونه‌کارها', 'briefcase'], ['messages', 'پیام‌ها', 'chat'], ['notifications', 'اعلان‌ها', 'bell'],
    ['profile', 'پروفایل من', 'user'], ['admin', 'مدیریت (نمایشی)', 'shield'],
  ];
  const BOTTOM = NAV.filter(([key]) => ['dashboard', 'projects', 'people', 'messages', 'notifications'].includes(key));

  async function resetDemo() {
    const ok = await ui.confirm({ title: 'بازنشانی داده نمایشی', message: 'همه تغییرات محلی پاک و داده اولیه برگردانده می‌شود. از حساب نیز خارج می‌شوید.', confirmLabel: 'بازنشانی' });
    if (!ok) return;
    ZO.store.reset();
    ui.toast('داده نمایشی بازنشانی شد.');
    ZO.router.go('#/');
    await ZO.app.render();
  }

  async function logout() {
    await ZO.services.auth.logout();
    ui.toast('از حساب خارج شدید.');
    ZO.router.go('#/');
  }

  const link = ([key, label, icon], section, count) => h('a', { href: `#/${key}`, 'aria-current': key === section ? 'page' : null, class: count && key === 'notifications' ? 'has-unread' : null },
    icon && ui.icon(icon), h('span', null, label), count ? h('span', { class: 'count' }, format.num(count)) : null);

  /** پیوند به بخشی از صفحه اصلی (با اسکرول نرم) */
  const anchor = (id, label) => h('a', { href: `#/?to=${id}`, 'data-anchor': id }, label);

  /** دکمه منو؛ آیکون بین «منو» و «بستن» عوض می‌شود */
  function drawerToggle(label, onToggle) {
    const button = ui.btn(label, { icon: 'menu', iconOnly: true, variant: 'ghost', onClick: () => onToggle() });
    button.classList.add('drawer-toggle');
    button.setExpanded = (open) => {
      button.setAttribute('aria-expanded', String(open));
      button.replaceChildren(ui.icon(open ? 'x' : 'menu'));
    };
    button.setAttribute('aria-expanded', 'false');
    return button;
  }

  function footer() {
    const col = (title, items) => h('nav', { 'aria-label': title }, h('h4', null, title), h('ul', { class: 'plain' }, items.map((x) => h('li', null, x))));
    const a = (text, href) => h('a', { href }, text);
    return h('footer', { class: 'footer', id: 'site-footer' }, h('div', { class: 'container stack' },
      h('div', { class: 'footer__cols' },
        h('div', { class: 'stack stack--sm' }, h('div', null, ui.brand()), h('p', { class: 'muted small' }, 'همکاری روی پروژه، ساخت تیم و نمایش دستاوردها در اکوسیستم ZERO ONE.')),
        col('کاوش', [a('پروژه‌ها', '#/projects'), a('افراد', '#/people'), anchor('features', 'امکانات'), anchor('how', 'چطور کار می‌کند')]),
        col('حساب', [a('ورود', '#/login'), a('ثبت‌نام', '#/register'), a('داشبورد', '#/dashboard')]),
        h('div', { class: 'stack stack--sm' }, ui.reference(), h('div', null, ui.btn('بازنشانی داده نمایشی', { variant: 'ghost', sm: true, icon: 'reset', onClick: resetDemo })))),
      h('div', { class: 'footer__legal row row--between' },
        h('p', { class: 'small muted' }, 'Zero One/zx'),
        h('div', { class: 'row' },
          ui.btn('پشتیبانی و ارتباط با ما', { variant: 'ghost', sm: true, icon: 'headset', onClick: () => ui.support.open() }),
          ui.btn('بازگشت به بالا', { variant: 'ghost', sm: true, icon: 'arrowUp', onClick: ui.motion.scrollToTop })))));
  }

  function publicLayout(main, section) {
    const me = ZO.services.auth.currentSync();
    const header = h('header', { class: 'topbar public-header' });
    const setOpen = (open) => { header.classList.toggle('is-open', open); toggle.setExpanded(open); };
    const toggle = drawerToggle('منوی اصلی', () => setOpen(!header.classList.contains('is-open')));
    header.addEventListener('click', (e) => { if (e.target.closest('.nav a')) setOpen(false); });
    header.addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('is-open')) { setOpen(false); toggle.focus(); } });
    header.append(h('div', { class: 'topbar__inner' }, toggle, ui.brand(),
      h('nav', { class: 'nav', 'aria-label': 'ناوبری اصلی' },
        [['', 'خانه', 'home'], ['projects', 'پروژه‌ها', 'folder'], ['people', 'افراد', 'users']].map((i) => link(i, section)),
        anchor('features', 'امکانات'), anchor('how', 'چطور کار می‌کند')),
      h('span', { class: 'topbar__spacer' }),
      me
        ? ui.btn('داشبورد', { href: '#/dashboard', sm: true, icon: 'grid' })
        : [ui.btn('ورود', { href: '#/login', variant: 'ghost', sm: true }), ui.btn('ثبت‌نام', { href: '#/register', sm: true })]));
    return [header, main, footer()];
  }

  /** منوی بازشوی کاربر در سربرگ داشبورد */
  function userMenu(me) {
    const item = (label, icon, href) => h('a', { href }, ui.icon(icon), label);
    const action = (label, icon, onClick) => h('button', { type: 'button', onClick: () => { setOpen(false); onClick(); } }, ui.icon(icon), label);
    const panel = h('div', { class: 'menu__panel', id: 'user-menu', hidden: true },
      item('پروفایل من', 'user', '#/profile'), item('نمونه‌کارها', 'briefcase', '#/portfolio'), item('صفحه اصلی', 'home', '#/'),
      action('بازنشانی داده نمایشی', 'reset', resetDemo), action('خروج', 'logout', logout));
    const trigger = h('button', { type: 'button', class: 'menu__trigger', 'aria-label': 'منوی حساب کاربری', 'aria-expanded': 'false', 'aria-controls': 'user-menu', onClick: () => setOpen(panel.hidden) },
      ui.avatar(me), ui.icon('chevron'));
    const root = h('div', { class: 'menu' }, trigger, panel);
    const outside = (e) => { if (!root.contains(e.target)) setOpen(false); };
    function setOpen(open) {
      panel.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      document[open ? 'addEventListener' : 'removeEventListener']('click', outside);
    }
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); setOpen(false); trigger.focus(); } });
    root.addEventListener('focusout', (e) => { if (e.relatedTarget && !root.contains(e.relatedTarget)) setOpen(false); });
    panel.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    return root;
  }

  function appLayout(main, section, me) {
    const unread = { messages: ZO.services.messages.unreadCount(), notifications: ZO.services.notifications.unreadCount() };
    const shell = h('div', { class: 'shell' });
    const setOpen = (open, restore = true) => {
      shell.classList.toggle('is-open', open);
      toggle.setExpanded(open);
      if (open) requestAnimationFrame(() => shell.querySelector('.sidebar .nav a').focus()); else if (restore) toggle.focus();
    };
    const toggle = drawerToggle('منو', () => setOpen(!shell.classList.contains('is-open')));
    shell.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shell.classList.contains('is-open')) setOpen(false); });

    const sidebar = h('aside', { class: 'sidebar' }, h('div', null, ui.brand('#/')),
      h('nav', { class: 'nav', 'aria-label': 'ناوبری اصلی' }, NAV.map((i) => link(i, section, unread[i[0]]))),
      h('div', { class: 'sidebar__foot' },
        ui.reference(true),
        ui.btn('بازنشانی داده نمایشی', { variant: 'ghost', sm: true, icon: 'reset', onClick: resetDemo }),
        ui.btn('خروج', { variant: 'secondary', sm: true, icon: 'logout', onClick: logout })));
    sidebar.addEventListener('click', (e) => { if (e.target.closest('.nav a')) setOpen(false, false); });

    const counter = (key, label, icon) => h('a', { class: `btn btn--ghost btn--icon${unread[key] && icon === 'bell' ? ' has-unread' : ''}`, href: `#/${key}`, 'aria-label': `${label}${unread[key] ? `، ${format.num(unread[key])} خوانده‌نشده` : ''}` },
      ui.icon(icon), unread[key] ? h('span', { class: 'count' }, format.num(unread[key])) : null);

    shell.append(sidebar,
      h('button', { class: 'drawer-scrim', type: 'button', 'aria-label': 'بستن منو', onClick: () => setOpen(false) }),
      h('div', { class: 'shell__main' },
        h('header', { class: 'topbar' }, h('div', { class: 'topbar__inner' }, toggle,
          h('span', { class: 'badge badge--info' }, 'حالت نمایشی'),
          h('span', { class: 'topbar__spacer' }),
          counter('messages', 'پیام‌ها', 'chat'), counter('notifications', 'اعلان‌ها', 'bell'),
          userMenu(me))),
        main));

    const bottom = h('nav', { class: 'bottom-nav', 'aria-label': 'ناوبری پایین' }, BOTTOM.map((i) => link(i, section)));
    return [shell, bottom];
  }

  ZO.ui.layout = { publicLayout, appLayout };
})(globalThis.ZO);
