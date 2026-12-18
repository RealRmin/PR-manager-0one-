(function (ZO) {
  const { h, format } = ZO.utils;
  const { ui } = ZO;
  const admin = () => ZO.services.admin;

  /** جدولی که در موبایل به کارت تبدیل می‌شود */
  const table = (headers, rows) => h('div', { class: 'card table-wrap' }, h('table', { class: 'table-cards' },
    h('thead', null, h('tr', null, headers.map((t) => h('th', { scope: 'col' }, t)))),
    h('tbody', null, rows.map((cells) => h('tr', null, cells.map((c, i) => h('td', { 'data-label': headers[i] }, h('span', null, c))))))));

  const act = (label, action, { variant = 'secondary', key, confirm } = {}) => ui.btn(label, { sm: true, variant, key, onClick: async () => {
    if (confirm && !await ui.confirm({ title: label, message: confirm })) return;
    ui.run(action, 'انجام شد (نمایشی).');
  } });

  const STATUS = { open: ['باز', 'warning'], resolved: ['رسیدگی‌شده', 'success'], dismissed: ['رد شده', ''], pending: ['در انتظار', 'warning'], approved: ['تأیید شده', 'success'], rejected: ['رد شده', 'danger'] };
  const state = (s) => ui.badge(...STATUS[s]);

  const tabs = {
    overview: async () => {
      const s = await admin().stats();
      const max = Math.max(1, ...s.byCategory.map((c) => c.count));
      return h('div', { class: 'stack' },
        h('div', { class: 'grid grid--stats' },
          ui.stat('کاربران', s.users, 'users'), ui.stat('پروژه‌ها', s.projects, 'folder'), ui.stat('وظایف', s.tasks, 'task'), ui.stat('گزارش باز', s.openReports, 'flag'), ui.stat('در صف بررسی', s.pending, 'shield')),
        ui.card('پروژه‌ها بر اساس دسته', h('ul', { class: 'bars', role: 'list' }, s.byCategory.map((c) => h('li', null,
          h('span', { class: 'small' }, c.label),
          h('div', { class: 'progress' }, h('progress', { max, value: String(c.count), 'aria-label': c.label }), h('span', { class: 'small' }, format.num(c.count))))))));
    },
    users: async () => {
      const me = ZO.services.auth.require();
      return table(['نام', 'ایمیل', 'نقش', 'وضعیت', 'عملیات'], (await admin().users()).map((u) => [
        h('a', { href: `#/people/${u.id}` }, u.name), h('span', { class: 'ltr' }, u.email), u.role === 'admin' ? 'مدیر' : 'عضو',
        u.status === 'active' ? ui.badge('فعال', 'success') : ui.badge('تعلیق', 'danger'),
        u.id === me.id ? 'حساب شما' : act(u.status === 'active' ? 'تعلیق' : 'فعال‌سازی', () => admin().toggleUser(u.id), { key: `user-${u.id}` }),
      ]));
    },
    projects: async () => table(['عنوان', 'مالک', 'وضعیت', 'نمایش', 'عملیات'], (await admin().projects()).map((p) => [
      p.hidden ? p.title : h('a', { href: `#/projects/${p.id}` }, p.title), p.owner?.name ?? '—', ui.statusBadge(p.status),
      h('span', { class: 'row' }, p.featured ? ui.badge('برگزیده', 'info') : null, p.hidden ? ui.badge('پنهان', 'warning') : ui.badge('عمومی')),
      h('span', { class: 'row' },
        act(p.featured ? 'حذف از برگزیده' : 'برگزیده', () => admin().toggleProject(p.id, 'featured'), { key: `feat-${p.id}` }),
        act(p.hidden ? 'بازگرداندن' : 'پنهان کردن', () => admin().toggleProject(p.id, 'hidden'), { key: `hide-${p.id}` }),
        act('حذف', () => admin().removeProject(p.id), { variant: 'danger', confirm: `«${p.title}» حذف شود؟` })),
    ])),
    reports: async () => table(['موضوع', 'دلیل', 'گزارش‌دهنده', 'وضعیت', 'عملیات'], (await admin().reports()).map((r) => [
      r.subject, r.reason, r.reporter?.name ?? '—', state(r.status),
      r.status === 'open' ? h('span', { class: 'row' }, act('رسیدگی شد', () => admin().setReport(r.id, 'resolved')), act('رد گزارش', () => admin().setReport(r.id, 'dismissed')))
        : act('بازگشایی', () => admin().setReport(r.id, 'open')),
    ])),
    moderation: async () => {
      const queue = await admin().queue();
      return ui.card('صف بررسی محتوا', ui.list(queue.map((m) => h('li', null,
        h('div', { class: 'list__main' }, h('strong', null, m.title), h('p', null, m.excerpt), h('span', { class: 'small muted' }, m.author?.name ?? '')),
        h('div', { class: 'row' }, state(m.status),
          m.status === 'pending'
            ? [act('تأیید', () => admin().setModeration(m.id, 'approved')), act('رد', () => admin().setModeration(m.id, 'rejected'), { variant: 'danger' })]
            : act('بازگشت به صف', () => admin().setModeration(m.id, 'pending'))))), 'موردی در صف نیست.'));
    },
  };

  ZO.pages.admin = async function adminPage({ params }) {
    const tab = Object.hasOwn(tabs, params.tab) ? params.tab : 'overview';
    const labels = [['overview', 'نمای کلی'], ['users', 'کاربران'], ['projects', 'پروژه‌ها'], ['reports', 'گزارش‌ها'], ['moderation', 'بررسی محتوا']];
    return [
      ui.pageHead('پنل مدیریت', 'پیش‌نمایش نمایشی'),
      h('p', { class: 'alert alert--info' }, ui.icon('shield'), 'این پنل کنترل دسترسی واقعی ندارد و همه عملیات ساختگی و محلی است.'),
      ui.tabs(labels.map(([k, v]) => [k, v, `#/admin/${k}`]), tab, 'بخش‌های مدیریت'),
      await tabs[tab](),
    ];
  };
})(globalThis.ZO);
