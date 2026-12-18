(function (ZO) {
  const { h, format } = ZO.utils;
  const { rules } = ZO.utils.validation;
  const { ui } = ZO;
  const C = ZO.data.constants;

  function editProfile(user) {
    const link = (label) => user.links.find((l) => l.label === label)?.url || '';
    ui.formModal({
      title: 'ویرایش پروفایل',
      submitLabel: 'ذخیره',
      success: 'پروفایل ذخیره شد.',
      values: { ...user, website: link('وب‌سایت'), github: link('GitHub'), linkedin: link('LinkedIn') },
      fields: [
        { name: 'name', label: 'نام کامل' },
        { name: 'title', label: 'عنوان حرفه‌ای' },
        { name: 'bio', label: 'معرفی', type: 'textarea' },
        { name: 'category', label: 'حوزه', type: 'select', options: Object.entries(C.professions) },
        { name: 'availability', label: 'وضعیت همکاری', type: 'select', options: Object.entries(C.availability).map(([k, v]) => [k, v[0]]) },
        { name: 'skills', label: 'مهارت‌ها', type: 'list' },
        { name: 'expertise', label: 'تخصص‌ها', type: 'list' },
        { name: 'website', label: 'وب‌سایت', ltr: true },
        { name: 'github', label: 'GitHub', ltr: true },
        { name: 'linkedin', label: 'LinkedIn', ltr: true },
      ],
      schema: {
        name: [rules.required, rules.min(3), rules.max(60)], title: [rules.required, rules.max(80)], bio: [rules.max(600)],
        website: [rules.url], github: [rules.url], linkedin: [rules.url],
      },
      onSubmit: (data) => ZO.services.people.updateProfile(data),
    });
  }

  ZO.pages.profile = async function profile({ params }) {
    const me = ZO.services.auth.currentSync();
    const user = await ZO.services.people.get(params.id || me.id);
    const works = await ZO.services.portfolio.list(user.id);
    const collaborators = [...new Set(user.projects.flatMap((p) => p.memberIds))]
      .filter((id) => id !== user.id).map((id) => ZO.store.db.users.find((u) => u.id === id)).filter(Boolean);

    const actions = user.isMe
      ? [ui.btn('ویرایش پروفایل', { icon: 'edit', onClick: () => editProfile(user) })]
      : [ui.followButton('user', user, false), ui.btn('پیام', { variant: 'secondary', icon: 'chat', onClick: async () => {
        if (ui.needLogin()) return;
        ZO.router.go(`#/messages/${await ZO.services.messages.start(user.id)}`);
      } })];

    return [
      h('section', { class: 'card profile' },
        h('div', { class: 'profile__banner' }),
        h('div', { class: 'profile__body' },
          h('div', { class: 'row row--between' }, ui.avatar(user, 'lg'), h('div', { class: 'row' }, actions)),
          h('div', null, h('h1', null, user.name), h('div', { class: 'muted' }, h('span', { class: 'ltr' }, `@${user.username}`), ` · ${user.title}`), ui.availability(user.availability)),
          h('p', null, user.bio || 'هنوز معرفی‌ای نوشته نشده است.'))),
      h('div', { class: 'grid grid--stats' },
        ui.stat('پروژه', user.stats.projects, 'folder'), ui.stat('همکار', user.stats.collaborations, 'handshake'),
        ui.stat('دنبال‌کننده', user.stats.followers, 'users'), ui.stat('نمونه‌کار', user.stats.portfolio, 'briefcase')),
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          ui.card('سابقه پروژه', ui.list(user.projects.map((p) => h('li', null,
            h('div', { class: 'list__main' }, h('a', { href: `#/projects/${p.id}` }, p.title), h('div', { class: 'small muted' }, p.ownerId === user.id ? 'مالک پروژه' : 'عضو تیم')),
            ui.statusBadge(p.status))), 'هنوز در پروژه‌ای نیست.')),
          ui.section('نمونه‌کارها', user.isMe ? h('a', { href: '#/portfolio' }, 'مدیریت') : null,
            works.length ? h('div', { class: 'grid' }, works.map((w) => ZO.pages.portfolioCard(w))) : ui.empty('نمونه‌کاری ثبت نشده است'))),
        h('div', { class: 'stack' },
          ui.card('مهارت‌ها', user.skills.length ? ui.chips(user.skills) : h('p', { class: 'muted' }, 'ثبت نشده')),
          ui.card('تخصص', user.expertise.length ? ui.chips(user.expertise) : h('p', { class: 'muted' }, 'ثبت نشده')),
          ui.card('پیوندها', ui.list(user.links.map((l) => h('li', null, h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer' }, l.label))), 'پیوندی ثبت نشده')),
          ui.card('همکاری‌ها', ui.list(collaborators.map((u) => h('li', null, ui.person(u))), 'هنوز همکاری‌ای ثبت نشده')))),
    ];
  };
})(globalThis.ZO);
