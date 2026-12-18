(function (ZO) {
  const { h, format } = ZO.utils;
  const { ui } = ZO;
  const C = ZO.data.constants;
  const defaults = () => ({ q: '', skill: '', category: '', availability: '' });
  let filters = defaults();

  ZO.pages.people = async function people() {
    const results = h('div', { class: 'stack' });
    const panel = h('div', { class: 'card filters' });
    let token = 0;

    async function update() {
      const current = ++token;
      const items = await ZO.services.people.list(filters);
      if (current !== token) return;
      results.replaceChildren(
        h('p', { class: 'muted', role: 'status' }, `${format.num(items.length)} عضو`),
        items.length ? h('div', { class: 'grid' }, items.map(ui.personCard))
          : ui.empty('کسی پیدا نشد', 'عبارت یا فیلترها را تغییر دهید.', ui.btn('حذف فیلترها', { variant: 'secondary', onClick: reset })));
    }

    function buildPanel() {
      const any = (entries) => [['', 'همه'], ...entries];
      panel.replaceChildren(
        ui.filter('جست‌وجو', filters, 'q', null, update),
        ui.filter('مهارت', filters, 'skill', any(C.skills.map((s) => [s, s])), update),
        ui.filter('حوزه حرفه‌ای', filters, 'category', any(Object.entries(C.professions)), update),
        ui.filter('دسترس‌پذیری', filters, 'availability', any(Object.entries(C.availability).map(([k, v]) => [k, v[0]])), update));
    }

    async function reset() { filters = defaults(); buildPanel(); await update(); }

    buildPanel();
    await update();
    return [ui.pageHead('کشف افراد', 'هم‌تیمی بعدی خود را پیدا کنید.'), panel, results];
  };
})(globalThis.ZO);
