(function (ZO) {
  const { h, format } = ZO.utils;
  const { ui } = ZO;
  const C = ZO.data.constants;
  let category = '';
  const ICONS = { collab: 'handshake', task: 'task', message: 'chat', follow: 'follow', system: 'info' };

  ZO.pages.notifications = async function notifications() {
    const service = ZO.services.notifications;
    const items = await service.list(category);
    const unread = service.unreadCount();

    return [
      ui.pageHead('اعلان‌ها', unread ? `${format.num(unread)} اعلان خوانده‌نشده` : 'همه اعلان‌ها خوانده شده‌اند.',
        ui.btn('خواندن همه', { variant: 'secondary', icon: 'checkAll', disabled: !unread, onClick: () => ui.run(() => service.markAllRead(), 'همه خوانده شد.') })),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'دسته اعلان' },
        [['', 'همه'], ...Object.entries(C.notificationCategories)].map(([key, label]) =>
          h('button', { type: 'button', 'aria-pressed': String(key === category), 'data-key': `cat-${key}`, onClick: () => { category = key; ZO.app.refresh(); } }, label))),
      items.length ? ui.card(null, h('ul', { class: 'list' }, items.map((n) => h('li', { class: n.read ? null : 'unread', 'data-note': n.id },
        h('span', { class: 'note__icon' }, ui.icon(ICONS[n.category])),
        h('div', { class: 'list__main' },
          h('a', { href: n.link, onClick: () => { service.setRead(n.id); } }, n.text),
          h('div', { class: 'row small muted' }, ui.badge(C.notificationCategories[n.category]), format.relative(n.at), n.read ? '' : h('strong', null, 'خوانده‌نشده'))),
        ui.btn(n.read ? 'علامت خوانده‌نشده' : 'خوانده شد', { sm: true, variant: 'ghost', key: `read-${n.id}`, onClick: () => ui.run(() => service.setRead(n.id, !n.read)) })))))
        : ui.empty('اعلانی نیست', 'در این دسته اعلانی ندارید.'),
    ];
  };
})(globalThis.ZO);
