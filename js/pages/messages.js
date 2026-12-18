(function (ZO) {
  const { h, format } = ZO.utils;
  const { ui } = ZO;
  const drafts = new Map();
  const REPLY_DELAY = 1200;
  let search = '';

  ZO.pages.messages = async function messages({ params }) {
    const service = ZO.services.messages;
    const me = ZO.services.auth.require();
    const selected = params.id ? await service.open(params.id) : null;
    const listBox = h('div', { class: 'chat__items' });
    let token = 0;

    async function updateList() {
      const current = ++token;
      const items = await service.list(search);
      if (current !== token) return;
      listBox.replaceChildren(...(items.length ? items.map((c) => h('a', { class: 'chat__item', href: `#/messages/${c.id}`, 'aria-current': c.id === selected?.id ? 'true' : null },
        ui.avatar(c.other),
        h('div', { class: 'grow' }, h('strong', null, c.other.name), h('div', { class: 'small muted chat__preview' }, c.last?.text || 'هنوز پیامی نیست'),
          c.last ? h('div', { class: 'small muted' }, format.relative(c.last.at)) : null),
        c.unread ? h('span', { class: 'count' }, format.num(c.unread)) : null))
        : [h('p', { class: 'muted center' }, 'گفت‌وگویی پیدا نشد.')]));
    }

    const bubble = (m) => h('div', { class: `bubble${m.senderId === me.id ? ' bubble--mine' : ''}` },
      h('small', null, m.senderId === me.id ? 'شما' : selected.other.name), m.text, h('small', null, format.dateTime(m.at)));

    function thread() {
      if (!selected) return ui.empty('گفت‌وگویی انتخاب نشده', 'یک گفت‌وگو را از فهرست انتخاب کنید.');
      const history = h('div', { class: 'chat__history', 'data-scroll-end': true, role: 'log', 'aria-label': 'تاریخچه پیام‌ها' },
        selected.messages.length ? selected.messages.map(bubble) : h('p', { class: 'muted center', 'data-empty': true }, 'اولین پیام را بفرستید.'));
      const typing = h('p', { class: 'small muted', role: 'status', hidden: true }, `${selected.other.name} در حال نوشتن است…`);
      const input = h('input', { class: 'input', 'aria-label': 'متن پیام', placeholder: 'پیام بنویسید…', maxlength: 1000, autocomplete: 'off', value: drafts.get(selected.id) || '',
        onInput: (e) => drafts.set(selected.id, e.target.value) });
      const add = (message) => {
        history.querySelector('[data-empty]')?.remove();
        typing.before(bubble(message));
        history.scrollTop = history.scrollHeight;
        updateList();
      };
      history.append(typing);

      const form = h('form', { class: 'chat__compose', onSubmit: async (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) { input.focus(); return; }
        input.value = '';
        drafts.delete(selected.id);
        add(await service.send(selected.id, text));
        typing.hidden = false;
        history.scrollTop = history.scrollHeight;
        setTimeout(async () => {
          if (ZO.services.auth.currentSync()?.id !== me.id) return; // خروج یا بازنشانی
          const reply = await service.simulateReply(selected.id);
          if (!history.isConnected) return; // پاسخ ذخیره شده و خوانده‌نشده می‌ماند
          typing.hidden = true;
          await service.open(selected.id);
          add(reply);
        }, REPLY_DELAY);
      } }, input, ui.btn('ارسال', { type: 'submit', icon: 'send' }));

      return [
        h('div', { class: 'chat__head row' },
          h('a', { class: 'btn btn--secondary btn--sm chat__back', href: '#/messages' }, 'بازگشت'),
          ui.person(selected.other)),
        history, form,
      ];
    }

    const searchInput = h('input', { class: 'input', type: 'search', 'aria-label': 'جست‌وجوی گفت‌وگو', placeholder: 'جست‌وجوی گفت‌وگو…', value: search,
      onInput: (e) => { search = e.target.value; updateList(); } });
    await updateList();

    return [
      ui.pageHead('پیام‌ها', 'پیام‌ها و پاسخ‌ها در این پیش‌نمایش شبیه‌سازی می‌شوند.'),
      h('div', { class: `card chat${selected ? ' chat--open' : ''}` },
        h('div', { class: 'chat__list' }, h('div', { class: 'field' }, searchInput), listBox),
        h('div', { class: 'chat__thread' }, thread())),
    ];
  };
})(globalThis.ZO);
