(function (ZO) {
  const { h, format } = ZO.utils;
  const { ui } = ZO;
  const C = ZO.data.constants;
  const PAGE_SIZE = 6;
  const defaults = () => ({ q: '', category: '', skill: '', status: '', role: '', sort: 'newest', featured: false, limit: PAGE_SIZE });
  let filters = defaults();

  /** فیلتر برچسب‌دار مشترک بین صفحه‌های کشف */
  ui.filter = function filter(label, state, name, options, onChange) {
    const id = `flt-${name}`;
    const control = options
      ? h('select', { id, class: 'input', value: state[name], onChange: (e) => { state[name] = e.target.value; onChange(); } }, options.map(([v, t]) => h('option', { value: v }, t)))
      : h('input', { id, class: 'input', type: 'search', value: state[name], placeholder: 'عنوان، مهارت…', onInput: (e) => { state[name] = e.target.value; onChange(); } });
    return h('div', { class: `field${options ? '' : ' filters__search'}` }, h('label', { for: id }, label), control);
  };

  ZO.pages.projects = async function projects() {
    const results = h('div', { class: 'stack' });
    const panel = h('div', { class: 'card filters' });
    let token = 0;

    async function update() {
      const current = ++token;
      const { items, total } = await ZO.services.projects.list(filters);
      if (current !== token) return;
      results.replaceChildren(
        h('p', { class: 'muted', role: 'status' }, `${format.num(total)} پروژه`),
        total ? h('div', { class: 'grid' }, items.map(ui.projectCard))
          : ui.empty('پروژه‌ای پیدا نشد', 'عبارت یا فیلترها را تغییر دهید.', ui.btn('حذف فیلترها', { variant: 'secondary', onClick: reset })),
        total > items.length ? h('div', { class: 'row center' }, ui.btn('نمایش بیشتر', { variant: 'secondary', icon: 'chevron', key: 'load-more', onClick: () => { filters.limit += PAGE_SIZE; update(); } })) : '',
      );
    }

    const change = () => { filters.limit = PAGE_SIZE; update(); };
    const any = (label, entries) => [['', label], ...entries];

    async function buildPanel() {
      const roles = await ZO.services.projects.roles();
      panel.replaceChildren(
        ui.filter('جست‌وجو', filters, 'q', null, change),
        ui.filter('دسته‌بندی', filters, 'category', any('همه', Object.entries(C.categories)), change),
        ui.filter('مهارت', filters, 'skill', any('همه', C.skills.map((s) => [s, s])), change),
        ui.filter('وضعیت', filters, 'status', any('همه', Object.entries(C.projectStatus).map(([k, v]) => [k, v[0]])), change),
        ui.filter('نقش موردنیاز', filters, 'role', any('همه', roles.map((r) => [r, r])), change),
        ui.filter('مرتب‌سازی', filters, 'sort', [['newest', 'تازه‌ترین'], ['progress', 'بیشترین پیشرفت'], ['team', 'بزرگ‌ترین تیم'], ['title', 'عنوان']], change),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: filters.featured, onChange: (e) => { filters.featured = e.target.checked; change(); } }), 'فقط برگزیده'),
        ui.btn('حذف فیلترها', { variant: 'ghost', icon: 'reset', onClick: reset }),
      );
    }

    async function reset() {
      filters = defaults();
      await buildPanel();
      await update();
    }

    await buildPanel();
    await update();
    return [
      ui.pageHead('کشف پروژه', 'پروژه‌ای پیدا کنید که به مهارت شما نیاز دارد.', ui.btn('پروژه تازه', { icon: 'plus', onClick: () => ui.projectForm() })),
      panel, results,
    ];
  };
})(globalThis.ZO);
