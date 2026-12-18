(function (ZO) {
  const { h, format } = ZO.utils;
  const { ui } = ZO;

  const FEATURES = [
    ['folder', 'کشف و انتشار پروژه', 'پروژه خود را منتشر کنید یا بر اساس مهارت، نقش و وضعیت پروژه پیدا کنید.'],
    ['users', 'ساخت تیم', 'افراد را ببینید، دنبال کنید و درخواست‌های همکاری را مدیریت کنید.'],
    ['grid', 'فضای کاری پروژه', 'وظایف، تخته کانبان، تحویل‌دادنی‌ها و فعالیت تیم در یک جا.'],
    ['briefcase', 'نمایش دستاوردها', 'نمونه‌کارها و سابقه همکاری، پروفایل حرفه‌ای شما را می‌سازند.'],
  ];
  const STEPS = [
    ['پروفایل بسازید', 'مهارت‌ها، تخصص و نمونه‌کارهایتان را ثبت کنید.'],
    ['پروژه پیدا یا منتشر کنید', 'نقش‌های موردنیاز را ببینید و درخواست همکاری بفرستید.'],
    ['تیم را هماهنگ کنید', 'کارها را روی تخته تقسیم کنید و پیشرفت را دنبال کنید.'],
    ['نتیجه را نشان دهید', 'خروجی پروژه را به نمونه‌کار خود اضافه کنید.'],
  ];

  /** پیش‌نمای زنده تخته از داده یک پروژه واقعیِ نمایشی */
  function heroBoard() {
    const tasks = ZO.store.db.tasks.filter((t) => t.projectId === 'p1');
    const columns = [['todo', 'برای انجام'], ['progress', 'در حال انجام'], ['done', 'انجام‌شده']];
    return h('figure', { class: 'card stack stack--sm' },
      h('figcaption', { class: 'row row--between' }, h('strong', null, 'نمونه: نوبت‌دهی کلینیک'), ui.badge('فضای پروژه')),
      h('div', { class: 'hero__board' }, columns.map(([key, label]) => h('div', null, h('span', { class: 'small muted' }, label),
        tasks.filter((t) => t.status === key).slice(0, 3).map((t) => h('div', { class: 'hero__task' }, t.title))))));
  }

  ZO.pages.landing = async function landing() {
    const me = ZO.services.auth.currentSync();
    const [projects, people] = await Promise.all([ZO.services.projects.list(), ZO.services.people.list()]);
    const featured = projects.items.filter((p) => p.featured).slice(0, 3);
    const openRoles = projects.items.filter((p) => p.status !== 'completed').reduce((n, p) => n + p.roles.length, 0);
    const section = (id, eyebrow, title, ...children) => h('section', { class: 'section container', id },
      h('div', { class: 'section__head' }, h('span', { class: 'eyebrow' }, eyebrow), h('h2', null, title)), children);
    const more = (label, href) => h('div', null, ui.btn(label, { href, variant: 'secondary', icon: 'arrowEnd' }));

    return [
      h('div', { class: 'hero-wrap', id: 'hero' }, h('div', { class: 'container hero' },
        h('div', { class: 'stack' },
          h('p', { class: 'eyebrow' }, ui.icon('layers'), 'ZERO ONE PROJECTS'),
          h('h1', null, h('span', null, 'پروژه پیدا کنید،'), h('span', { class: 'gradient-text' }, 'تیم بسازید'), h('span', null, 'و تا تحویل پیش ببرید.')),
          h('p', null, 'جایی برای همکاری: ایده را منتشر کنید، هم‌تیمی مناسب پیدا کنید، کارها را مدیریت کنید و دستاوردتان را نمایش دهید.'),
          h('div', { class: 'row hero__actions' },
            ui.btn(me ? 'رفتن به داشبورد' : 'شروع کنید', { href: me ? '#/dashboard' : '#/register', lg: true, icon: 'rocket' }),
            ui.btn('کشف پروژه‌ها', { href: '#/projects', variant: 'secondary', lg: true, icon: 'search' }))),
        h('div', { class: 'hero__visual' }, ui.logoTile(), heroBoard()))),
      h('div', { class: 'container grid grid--stats' },
        ui.stat('پروژه', projects.total, 'folder'), ui.stat('عضو', people.length, 'users'), ui.stat('نقش خالی', openRoles, 'handshake'),
        ui.stat('پروژه تکمیل‌شده', projects.items.filter((p) => p.status === 'completed').length, 'trophy')),
      section('featured', 'برگزیده', 'پروژه‌های برگزیده',
        h('div', { class: 'grid grid--featured' }, featured.map(ui.projectCard)), more('همه پروژه‌ها', '#/projects')),
      h('div', { class: 'section--band' }, section('people', 'هم‌تیمی‌ها', 'افرادی که می‌توانید با آن‌ها بسازید',
        h('div', { class: 'grid' }, people.filter((u) => !u.isMe).slice(0, 4).map(ui.personCard)), more('همه افراد', '#/people'))),
      section('features', 'امکانات', 'همه‌چیز برای ساختن تیمی',
        h('div', { class: 'grid' }, FEATURES.map(([icon, title, text]) => h('article', { class: 'card card--link stack stack--sm' },
          h('span', { class: 'feature__icon' }, ui.icon(icon)), h('h3', null, title), h('p', { class: 'muted' }, text))))),
      section('how', 'مسیر همکاری', 'چطور کار می‌کند', h('ol', { class: 'steps', role: 'list' }, STEPS.map(([title, text]) =>
        h('li', null, h('h3', null, title), h('p', { class: 'muted' }, text))))),
      section('community', 'جامعه', 'همکاری، نه فقط دنبال‌کردن',
        h('div', { class: 'cta' },
          h('h3', null, `${format.num(openRoles)} نقش در پروژه‌ها منتظر هم‌تیمی است.`),
          h('p', null, 'طراح، توسعه‌دهنده، مدیر محصول یا نویسنده؛ جای شما در یک تیم خالی است.'),
          ui.btn('یافتن نقش مناسب', { href: '#/projects', lg: true, icon: 'search' }))),
    ];
  };
})(globalThis.ZO);
