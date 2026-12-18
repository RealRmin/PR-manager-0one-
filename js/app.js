(function (ZO) {
  const { h } = ZO.utils;
  const { ui, router } = ZO;
  const P = ZO.pages;

  // section: آیتم فعال منو | auth: نیازمند ورود | public: همیشه با چیدمان عمومی
  router.add('/', { page: P.landing, section: '', title: 'خانه', public: true, bare: true });
  router.add('/login', { page: P.login, title: 'ورود', public: true });
  router.add('/register', { page: P.register, title: 'ثبت‌نام', public: true });
  router.add('/forgot', { page: P.forgot, title: 'بازیابی رمز', public: true });
  router.add('/dashboard', { page: P.dashboard, section: 'dashboard', title: 'داشبورد', auth: true });
  router.add('/projects', { page: P.projects, section: 'projects', title: 'کشف پروژه' });
  router.add('/projects/:id', { page: P.projectDetails, section: 'projects', title: 'جزئیات پروژه' });
  router.add('/projects/:id/workspace', { page: P.workspace, section: 'projects', title: 'فضای پروژه', auth: true });
  router.add('/projects/:id/workspace/:tab', { page: P.workspace, section: 'projects', title: 'فضای پروژه', auth: true });
  router.add('/people', { page: P.people, section: 'people', title: 'کشف افراد' });
  router.add('/people/:id', { page: P.profile, section: 'people', title: 'پروفایل' });
  router.add('/profile', { page: P.profile, section: 'profile', title: 'پروفایل من', auth: true });
  router.add('/portfolio', { page: P.portfolio, section: 'portfolio', title: 'نمونه‌کارها', auth: true });
  router.add('/messages', { page: P.messages, section: 'messages', title: 'پیام‌ها', auth: true });
  router.add('/messages/:id', { page: P.messages, section: 'messages', title: 'پیام‌ها', auth: true });
  router.add('/notifications', { page: P.notifications, section: 'notifications', title: 'اعلان‌ها', auth: true });
  router.add('/admin', { page: P.admin, section: 'admin', title: 'مدیریت', auth: true });
  router.add('/admin/:tab', { page: P.admin, section: 'admin', title: 'مدیریت', auth: true });

  const notFound = { route: { page: async () => ui.empty('صفحه پیدا نشد', 'نشانی را بررسی کنید.', ui.btn('بازگشت به خانه', { href: '#/' }), 'h1'), title: 'پیدا نشد', public: true }, params: {}, query: {} };
  let sequence = 0;

  async function render({ keep = false } = {}) {
    const token = ++sequence;
    const root = document.getElementById('app');
    const found = router.match(location.hash || '#/') || notFound;
    const { route } = found;
    const me = ZO.services.auth.currentSync();

    if (route.auth && !me) {
      location.replace(`#/login?next=${encodeURIComponent(location.hash)}`);
      return;
    }

    const focusKey = keep ? document.activeElement?.dataset?.key : null;
    const scroll = keep ? window.scrollY : 0;
    // موقعیت اسکرول افقی بخش‌هایی مثل کانبان حفظ می‌شود
    const inner = keep ? [...root.querySelectorAll('[data-keep-scroll]')].map((el) => [el.dataset.keepScroll, el.scrollLeft]) : [];
    const loading = keep ? null : setTimeout(() => {
      if (token === sequence) root.replaceChildren(h('div', { class: 'loading', role: 'status' }, ui.logo('brand__logo', 'ZERO ONE'), ui.icon('loader')));
    }, 150);

    let content;
    try {
      content = await route.page(found);
    } catch (error) {
      console.warn(error);
      content = ui.empty('نمایش این بخش ممکن نشد', error.message, ui.btn('بازگشت به خانه', { href: '#/' }), 'h1');
    }
    clearTimeout(loading);
    if (token !== sequence) return; // کاربر به صفحه دیگری رفته است

    const main = h('main', { id: 'main', tabindex: '-1', class: [!route.bare && 'page', !keep && 'page-enter'].filter(Boolean).join(' ') || null }, content);
    const usePublic = route.public || !me;
    root.replaceChildren(...(usePublic
      ? ui.layout.publicLayout(main, route.section)
      : ui.layout.appLayout(main, route.section, me)).filter(Boolean));
    document.title = `${route.title} | ZERO ONE PROJECTS`;

    // پس از قرار گرفتن در سند (مثلاً اسکرول تاریخچه گفت‌وگو)
    root.querySelectorAll('[data-scroll-end]').forEach((el) => { el.scrollTop = el.scrollHeight; });

    inner.forEach(([name, left]) => { const el = root.querySelector(`[data-keep-scroll="${name}"]`); if (el) el.scrollLeft = left; });
    window.scrollTo(0, scroll);
    if (focusKey) root.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
    else if (!keep) main.focus({ preventScroll: true });
    if (!keep) {
      ui.motion.reveal(root); // فقط هنگام ناوبری، نه پس از هر عملیات
      if (found.query.to) ui.motion.scrollToSection(found.query.to);
    }
    ui.sectionNav.mount(route.pattern, root); // پس از هر رندر؛ برای مسیر بدون پیکربندی فقط نشانگر قبلی را برمی‌دارد
  }

  ZO.app = { render: () => render(), refresh: () => render({ keep: true }) };

  document.querySelector('[data-skip]').addEventListener('click', (event) => {
    event.preventDefault();
    document.getElementById('main')?.focus();
  });
  // پیوندهای بخشی روی همان صفحه اصلی: بدون رندر دوباره، با اسکرول نرم
  document.addEventListener('click', (event) => {
    const target = event.target.closest?.('a[data-anchor]');
    if (!target || event.ctrlKey || event.metaKey || event.shiftKey || router.match(location.hash || '#/')?.route.pattern !== '/') return;
    if (ui.motion.scrollToSection(target.dataset.anchor)) event.preventDefault();
  });
  ui.motion.init();
  ui.support.init();
  window.addEventListener('hashchange', () => { ui.closeModals(); render(); });
  // همگام‌سازی بین دو زبانه مرورگر
  window.addEventListener('storage', (event) => { if (event.key?.startsWith('zo:')) { ZO.store.reload(); render({ keep: true }); } });
  render();
})(globalThis.ZO);
