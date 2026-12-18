(function (ZO) {
  const { h, format } = ZO.utils;
  const { ui } = ZO;

  ZO.pages.dashboard = async function dashboard() {
    const s = ZO.services;
    const me = s.auth.require();
    const [profile, mine, tasks, notes, chats, all, people] = await Promise.all([
      s.people.get(me.id), s.projects.mine(), s.tasks.mine(), s.notifications.list(), s.messages.list(), s.projects.list(), s.people.list(),
    ]);
    const active = mine.filter((p) => p.status === 'active' || p.status === 'recruiting');
    const activity = mine.flatMap((p) => p.activity.map((a) => ({ ...a, project: p }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
    const overlap = (item) => item.skills.filter((x) => me.skills.includes(x)).length;
    const recProjects = all.items.filter((p) => !p.isMember && p.status !== 'completed').sort((a, b) => overlap(b) - overlap(a)).slice(0, 3);
    const recPeople = people.filter((u) => !u.isMe && !u.isFollowing).sort((a, b) => overlap(b) - overlap(a)).slice(0, 3);
    const userName = (id) => ZO.store.db.users.find((u) => u.id === id)?.name ?? '';

    return [
      h('section', { class: 'welcome' },
        h('div', null,
          h('span', { class: 'eyebrow' }, ui.icon('rocket'), format.date(format.dayKey())),
          h('h1', null, `سلام، ${me.name.split(' ')[0]}`),
          h('p', { class: 'muted' }, `${me.title} · ${format.num(tasks.length)} وظیفه در انتظار شماست.`)),
        h('div', { class: 'row' },
          ui.btn('پروژه تازه', { icon: 'plus', onClick: () => ui.projectForm() }),
          ui.btn('نمونه‌کار تازه', { variant: 'secondary', icon: 'briefcase', onClick: () => ZO.pages.portfolioForm() }),
          ui.btn('یافتن هم‌تیمی', { variant: 'secondary', icon: 'users', href: '#/people' }))),
      h('div', { class: 'grid grid--stats' },
        ui.stat('پروژه فعال', active.length, 'rocket'), ui.stat('وظیفه باز', tasks.length, 'task'),
        ui.stat('دنبال‌کننده', profile.stats.followers, 'users'), ui.stat('همکاری', profile.stats.collaborations, 'handshake')),
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          ui.card('پروژه‌های فعال', ui.list(active.map((p) => h('li', null,
            h('div', { class: 'list__main' }, h('a', { href: `#/projects/${p.id}/workspace` }, p.title), ui.progress(p.progress)),
            ui.statusBadge(p.status))), 'هنوز پروژه فعالی ندارید.')),
          ui.card('وظایف در انتظار', ui.list(tasks.slice(0, 5).map((t) => h('li', null,
            h('div', { class: 'list__main' }, h('a', { href: `#/projects/${t.projectId}/workspace/board` }, t.title),
              h('div', { class: 'small muted' }, `${t.project.title} · ${t.due ? format.date(t.due) : 'بدون مهلت'}`)),
            format.isOverdue(t.due) ? ui.badge('مهلت گذشته', 'danger') : ui.priority(t.priority))), 'وظیفه بازی ندارید.')),
          ui.card('فعالیت‌های اخیر', ui.list(activity.map((a) => h('li', null,
            h('div', { class: 'list__main' }, `${userName(a.userId)} ${a.text}`, h('div', { class: 'small muted' }, `${a.project.title} · ${format.relative(a.at)}`)))), 'فعالیتی ثبت نشده است.'))),
        h('div', { class: 'stack' },
          ui.card('خلاصه پروفایل', ui.person(me), ui.chips(me.skills), h('div', null, ui.btn('مشاهده پروفایل', { href: '#/profile', variant: 'secondary', sm: true }))),
          ui.card('اعلان‌ها', ui.list(notes.slice(0, 3).map((n) => h('li', { class: n.read ? null : 'unread' },
            h('a', { href: n.link, class: 'list__main small' }, n.text))), 'اعلانی ندارید.'), h('a', { href: '#/notifications', class: 'small' }, 'همه اعلان‌ها')),
          ui.card('پیام‌ها', ui.list(chats.slice(0, 3).map((c) => h('li', null,
            h('a', { href: `#/messages/${c.id}`, class: 'list__main' }, h('strong', null, c.other.name), h('div', { class: 'small muted chat__preview' }, c.last?.text || 'هنوز پیامی نیست')),
            c.unread ? ui.badge(`${format.num(c.unread)} تازه`, 'info') : null)), 'گفت‌وگویی ندارید.')))),
      ui.section('پروژه‌های پیشنهادی', h('a', { href: '#/projects' }, 'همه'), h('div', { class: 'grid' }, recProjects.map(ui.projectCard))),
      ui.section('افراد پیشنهادی', h('a', { href: '#/people' }, 'همه'), h('div', { class: 'grid' }, recPeople.map(ui.personCard))),
    ];
  };
})(globalThis.ZO);
