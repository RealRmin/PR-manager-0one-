(function (ZO) {
  const { h, format } = ZO.utils;
  const { rules } = ZO.utils.validation;
  const { ui } = ZO;
  const C = ZO.data.constants;
  const userName = (id) => ZO.store.db.users.find((u) => u.id === id)?.name ?? '';

  const activityList = (items) => ui.list(items.map((a) => h('li', null,
    h('div', { class: 'list__main' }, `${userName(a.userId)} ${a.text}`, h('div', { class: 'small muted' }, format.relative(a.at))))), 'فعالیتی ثبت نشده است.');

  const tabs = {
    overview: async (p) => {
      const tasks = await ZO.services.tasks.list(p.id);
      const count = (status) => tasks.filter((t) => t.status === status).length;
      return h('div', { class: 'stack' },
        h('div', { class: 'grid grid--stats' },
          ui.stat('همه وظایف', tasks.length, 'task'), ui.stat('در حال انجام', count('progress'), 'activity'), ui.stat('در بازبینی', count('review'), 'eye'), ui.stat('انجام‌شده', count('done'), 'success')),
        h('div', { class: 'split' },
          h('div', { class: 'stack' },
            ui.card('اطلاعات مشترک پروژه', h('p', null, p.description), ui.chips(p.skills), h('h3', null, 'هدف‌ها'), h('ul', null, p.goals.map((g) => h('li', null, g)))),
            ui.card('آخرین فعالیت‌ها', activityList(p.activity.slice(0, 5)))),
          h('div', { class: 'stack' },
            ui.card('پیشرفت', ui.progress(p.progress)),
            ui.card('تیم', ui.list(p.members.map((m) => h('li', null, ui.person(m))), 'بدون عضو')))));
    },
    tasks: (p) => ZO.pages.taskList(p),
    board: (p) => ZO.pages.kanban(p),
    team: async (p) => h('div', { class: 'stack' },
      ui.card('اعضای تیم', ui.list(p.members.map((m) => h('li', null, ui.person(m), m.id === p.ownerId ? ui.badge('مالک') : ui.availability(m.availability))), 'بدون عضو')),
      p.isOwner ? await ZO.pages.requestsCard(p.id) : null),
    files: async (p) => ui.card('تحویل‌دادنی‌ها',
      h('p', { class: 'alert alert--info' }, ui.icon('info'), 'پیش‌نمایش: فقط نام فایل ثبت می‌شود و هیچ فایلی بارگذاری نمی‌شود.'),
      ui.form({
        submitLabel: 'ثبت تحویل‌دادنی',
        fields: [{ name: 'name', label: 'نام فایل', ltr: true }],
        schema: { name: [rules.required, rules.max(100)] },
        onSubmit: async ({ name }) => { await ZO.services.projects.addFile(p.id, name); ui.toast('ثبت شد.'); await ZO.app.refresh(); },
      }),
      ui.list(p.files.map((f) => h('li', null,
        h('div', { class: 'list__main' }, h('bdi', null, f.name), h('div', { class: 'small muted' }, `${userName(f.by)} · ${format.relative(f.at)}`)))), 'هنوز چیزی تحویل نشده است.')),
    activity: async (p) => ui.card('فعالیت پروژه', activityList(p.activity)),
  };

  const LABELS = { overview: 'نمای کلی', tasks: 'وظایف', board: 'تخته کانبان', team: 'تیم', files: 'تحویل‌دادنی‌ها', activity: 'فعالیت' };

  ZO.pages.workspace = async function workspace({ params }) {
    const project = await ZO.services.projects.get(params.id);
    if (!project.isMember) {
      return ui.empty('فضای پروژه مخصوص اعضای تیم است', 'برای دسترسی، درخواست همکاری بفرستید.', ui.btn('صفحه پروژه', { href: `#/projects/${project.id}` }), 'h1');
    }
    const tab = Object.hasOwn(tabs, params.tab) ? params.tab : 'overview';
    return [
      ui.pageHead(project.title, `فضای پروژه · ${C.projectStatus[project.status][0]}`, ui.btn('صفحه عمومی پروژه', { variant: 'secondary', icon: 'external', href: `#/projects/${project.id}` })),
      ui.tabs(Object.entries(LABELS).map(([k, v]) => [k, v, `#/projects/${project.id}/workspace/${k}`]), tab, 'بخش‌های پروژه'),
      await tabs[tab](project),
    ];
  };
})(globalThis.ZO);
