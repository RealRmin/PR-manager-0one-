(function (ZO) {
  const { h, format } = ZO.utils;
  const C = ZO.data.constants;
  const { ui } = ZO;
  const { rules } = ZO.utils.validation;

  const needLogin = () => {
    if (ZO.services.auth.currentSync()) return false;
    ui.toast('برای این کار ابتدا وارد شوید.');
    ZO.router.go(`#/login?next=${encodeURIComponent(location.hash)}`);
    return true;
  };
  ui.needLogin = needLogin;

  ui.followButton = (type, item, sm = true) => ui.btn(item.isFollowing ? 'دنبال می‌کنید' : 'دنبال کردن', {
    variant: item.isFollowing ? 'secondary' : '', sm, icon: item.isFollowing ? 'following' : 'follow', pressed: item.isFollowing, key: `follow-${type}-${item.id}`,
    onClick: () => { if (!needLogin()) ui.run(() => ZO.services[type === 'user' ? 'people' : 'projects'].toggleFollow(item.id)); },
  });

  ui.projectCard = (p) => h('article', { class: 'card card--link project-card' },
    ui.cover(p.category, { image: p.coverImage }),
    h('div', { class: 'row row--between' }, ui.statusBadge(p.status), h('span', { class: 'small muted' }, C.categories[p.category])),
    h('h3', { class: 'card__title' }, h('a', { href: `#/projects/${p.id}` }, p.title)),
    h('p', { class: 'muted small clamp' }, p.summary),
    ui.chips(p.skills),
    h('div', { class: 'project-card__foot stack stack--sm' },
      p.roles.length ? h('p', { class: 'small' }, h('strong', null, 'نیازمند: '), p.roles.join('، ')) : null,
      ui.progress(p.progress, `پیشرفت ${p.title}`),
      h('div', { class: 'row row--between' },
        h('span', { class: 'small muted' }, `${format.num(p.members.length)} عضو`),
        ui.followButton('project', p))));

  ui.personCard = (u) => h('article', { class: 'card card--link project-card' },
    ui.person(u),
    h('div', { class: 'row' }, ui.availability(u.availability), h('span', { class: 'small muted' }, C.professions[u.category])),
    ui.chips(u.skills),
    h('div', { class: 'row row--between project-card__foot' },
      h('span', { class: 'small muted' }, `${format.num(u.stats.projects)} پروژه · ${format.num(u.stats.followers)} دنبال‌کننده`),
      u.isMe ? ui.badge('شما') : ui.followButton('user', u)));

  /** فرم مشترک ساخت و ویرایش پروژه */
  ui.projectForm = (project) => {
    if (needLogin()) return;
    ui.formModal({
      title: project ? 'ویرایش پروژه' : 'پروژه تازه',
      submitLabel: project ? 'ذخیره تغییرات' : 'انتشار پروژه',
      success: project ? 'پروژه ذخیره شد.' : 'پروژه منتشر شد.',
      values: project || { status: 'recruiting', category: 'web' },
      fields: [
        { name: 'title', label: 'عنوان پروژه' },
        { name: 'summary', label: 'خلاصه یک‌خطی' },
        { name: 'description', label: 'توضیحات', type: 'textarea' },
        { name: 'category', label: 'دسته‌بندی', type: 'select', options: Object.entries(C.categories) },
        { name: 'status', label: 'وضعیت', type: 'select', options: Object.entries(C.projectStatus).map(([k, v]) => [k, v[0]]) },
        { name: 'skills', label: 'مهارت‌های موردنیاز', type: 'list' },
        { name: 'roles', label: 'نقش‌های موردنیاز', type: 'list' },
        { name: 'goals', label: 'هدف‌های پروژه', type: 'list' },
      ],
      schema: {
        title: [rules.required, rules.min(4), rules.max(80)],
        summary: [rules.required, rules.max(160)],
        description: [rules.required, rules.min(20), rules.max(2000)],
        skills: [rules.required],
      },
      onSubmit: async (data) => {
        const id = await ZO.services.projects.save(data, project?.id);
        return project ? undefined : `#/projects/${id}`;
      },
    });
  };
})(globalThis.ZO);
