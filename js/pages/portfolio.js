(function (ZO) {
  const { h } = ZO.utils;
  const { rules } = ZO.utils.validation;
  const { ui } = ZO;

  ZO.pages.portfolioForm = function portfolioForm(item) {
    ui.formModal({
      title: item ? 'ویرایش نمونه‌کار' : 'نمونه‌کار تازه',
      submitLabel: 'ذخیره',
      success: 'نمونه‌کار ذخیره شد.',
      values: item || {},
      fields: [
        { name: 'title', label: 'عنوان' },
        { name: 'description', label: 'توضیحات', type: 'textarea' },
        { name: 'tech', label: 'فناوری‌ها', type: 'list' },
        { name: 'link', label: 'پیوند (اختیاری)', ltr: true },
        { name: 'achievement', label: 'دستاورد (اختیاری)' },
      ],
      schema: { title: [rules.required, rules.max(80)], description: [rules.required, rules.max(600)], link: [rules.url], achievement: [rules.max(120)] },
      onSubmit: (data) => ZO.services.portfolio.save(data, item?.id),
    });
  };

  ZO.pages.portfolioCard = (w, editable = false) => h('article', { class: 'card project-card' },
    ui.cover('portfolio', { image: w.image }),
    h('h3', null, w.title),
    h('p', { class: 'muted small' }, w.description),
    ui.chips(w.tech),
    w.achievement ? h('p', { class: 'small' }, h('strong', null, 'دستاورد: '), w.achievement) : null,
    w.link ? h('a', { class: 'small', href: w.link, target: '_blank', rel: 'noopener noreferrer' }, 'مشاهده پیوند') : null,
    editable ? h('div', { class: 'row project-card__foot' },
      ui.btn('ویرایش', { variant: 'secondary', sm: true, icon: 'edit', onClick: () => ZO.pages.portfolioForm(w) }),
      ui.btn('حذف', { variant: 'danger', sm: true, icon: 'trash', onClick: async () => {
        if (await ui.confirm({ title: 'حذف نمونه‌کار', message: `«${w.title}» حذف شود؟` })) ui.run(() => ZO.services.portfolio.remove(w.id), 'نمونه‌کار حذف شد.');
      } })) : null);

  ZO.pages.portfolio = async function portfolio() {
    const me = ZO.services.auth.require();
    const works = await ZO.services.portfolio.list(me.id);
    const add = () => ui.btn('افزودن نمونه‌کار', { icon: 'plus', onClick: () => ZO.pages.portfolioForm() });
    return [
      ui.pageHead('نمونه‌کارها', 'دستاوردهای خود را نمایش دهید.', add()),
      h('div', { class: 'grid grid--stats' },
        ui.stat('نمونه‌کار', works.length, 'briefcase'), ui.stat('دستاورد', works.filter((w) => w.achievement).length, 'trophy'),
        ui.stat('فناوری', new Set(works.flatMap((w) => w.tech)).size, 'layers')),
      works.length ? h('div', { class: 'grid' }, works.map((w) => ZO.pages.portfolioCard(w, true))) : ui.empty('هنوز نمونه‌کاری ندارید', 'اولین کار خود را اضافه کنید.', add()),
    ];
  };
})(globalThis.ZO);
