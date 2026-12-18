(function (ZO) {
  const { h, format } = ZO.utils;
  const { rules } = ZO.utils.validation;
  const { ui } = ZO;
  const C = ZO.data.constants;

  function joinForm(project) {
    if (ui.needLogin()) return;
    const roles = project.roles.length ? project.roles : ['همکار'];
    ui.formModal({
      title: 'درخواست همکاری',
      submitLabel: 'ارسال درخواست',
      success: 'درخواست شما ثبت شد.',
      fields: [
        { name: 'role', label: 'نقش', type: 'select', options: roles.map((r) => [r, r]) },
        { name: 'message', label: 'چرا می‌خواهید همکاری کنید؟', type: 'textarea' },
      ],
      schema: { message: [rules.required, rules.min(10), rules.max(500)] },
      onSubmit: (data) => ZO.services.projects.requestJoin(project.id, data),
    });
  }

  function joinActions(p) {
    if (p.isOwner) {
      return [
        ui.btn('ورود به فضای پروژه', { href: `#/projects/${p.id}/workspace`, icon: 'kanban' }),
        ui.btn('ویرایش', { variant: 'secondary', icon: 'edit', onClick: () => ui.projectForm(p) }),
        ui.btn('حذف پروژه', { variant: 'danger', icon: 'trash', onClick: async () => {
          if (!await ui.confirm({ title: 'حذف پروژه', message: `«${p.title}» و همه وظایف آن حذف شود؟` })) return;
          await ZO.services.projects.remove(p.id);
          ui.toast('پروژه حذف شد.');
          ZO.router.go('#/projects');
        } }),
      ];
    }
    const follow = ui.followButton('project', p, false);
    if (p.isMember) return [ui.btn('ورود به فضای پروژه', { href: `#/projects/${p.id}/workspace`, icon: 'kanban' }), follow];
    if (p.myRequest) return [ui.badge('درخواست شما در انتظار بررسی است', 'info'), ui.btn('لغو درخواست', { variant: 'secondary', onClick: () => ui.run(() => ZO.services.projects.cancelRequest(p.id), 'درخواست لغو شد.') }), follow];
    if (p.status === 'completed') return [follow];
    return [ui.btn('درخواست همکاری', { icon: 'handshake', onClick: () => joinForm(p) }), follow];
  }

  /** فهرست درخواست‌های در انتظار، فقط برای مالک */
  ZO.pages.requestsCard = async function requestsCard(projectId) {
    const requests = await ZO.services.projects.requests(projectId);
    return ui.card('درخواست‌های همکاری', ui.list(requests.map((r) => h('li', null,
      h('div', { class: 'list__main stack stack--sm' }, ui.person(r.user, r.role), h('p', { class: 'small muted' }, r.message)),
      h('div', { class: 'row' },
        ui.btn('پذیرفتن', { sm: true, onClick: () => ui.run(() => ZO.services.projects.decide(r.id, true), 'عضو به تیم اضافه شد.') }),
        ui.btn('رد', { sm: true, variant: 'secondary', onClick: () => ui.run(() => ZO.services.projects.decide(r.id, false), 'درخواست رد شد.') })))), 'درخواست تازه‌ای نیست.'));
  };

  ZO.pages.projectDetails = async function projectDetails({ params }) {
    const p = await ZO.services.projects.get(params.id);
    const updateForm = p.isOwner ? ui.form({
      submitLabel: 'انتشار به‌روزرسانی',
      fields: [{ name: 'text', label: 'خبر تازه پروژه', type: 'textarea' }],
      schema: { text: [rules.required, rules.max(500)] },
      onSubmit: async ({ text }) => { await ZO.services.projects.addUpdate(p.id, text); await ZO.app.refresh(); },
    }) : null;

    return [
      ui.cover(p.category, { image: p.coverImage, wide: true, label: 'جلد موقت پروژه' }),
      h('header', { class: 'stack stack--sm' },
        h('div', { class: 'row' }, ui.statusBadge(p.status), h('span', { class: 'muted' }, C.categories[p.category]), h('span', { class: 'muted small' }, `ایجاد: ${format.date(p.createdAt)}`)),
        h('h1', null, p.title),
        h('p', { class: 'muted' }, p.summary),
        h('div', { class: 'row' }, joinActions(p))),
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          ui.card('درباره پروژه', h('p', null, p.description)),
          ui.card('هدف‌ها', p.goals.length ? h('ul', null, p.goals.map((g) => h('li', null, g))) : h('p', { class: 'muted' }, 'هدفی ثبت نشده است.')),
          p.isOwner ? await ZO.pages.requestsCard(p.id) : null,
          ui.card('به‌روزرسانی‌ها', updateForm, ui.list(p.updates.map((u) => h('li', null, h('div', { class: 'list__main' }, h('p', null, u.text), h('span', { class: 'small muted' }, format.relative(u.at))))), 'هنوز به‌روزرسانی‌ای منتشر نشده است.'))),
        h('div', { class: 'stack' },
          ui.card('پیشرفت', ui.progress(p.progress)),
          ui.card('مالک', ui.person(p.owner)),
          ui.card('تیم', ui.list(p.members.map((m) => h('li', null, ui.person(m))), 'بدون عضو')),
          ui.card('مهارت‌های موردنیاز', ui.chips(p.skills)),
          ui.card('همکاران موردنیاز', p.roles.length ? ui.chips(p.roles) : h('p', { class: 'muted' }, 'در حال حاضر نقشی خالی نیست.')))),
    ];
  };
})(globalThis.ZO);
