/* دکمه شناور «پشتیبانی و ارتباط با ما» و پنل آن. متن‌ها و راه‌های تماس از ZO.config.support می‌آید. */
(function (ZO) {
  const { h } = ZO.utils;
  const { ui } = ZO;
  const FEEDBACK_MS = 2000;
  let fab = null;

  /** یک کارت تماس. بدون مقدار معتبر: کارت «به‌زودی» بدون هیچ پیوند یا دکمه */
  function contactCard(contact, resolved, announce) {
    const { emptyLabel } = ZO.config.support;
    const text = h('span', { class: 'contact__text' }, h('strong', null, contact.title),
      resolved ? h('bdi', { class: 'contact__value ltr' }, resolved.display) : h('span', { class: 'contact__soon' }, emptyLabel));
    if (!resolved) {
      return h('li', { class: 'contact contact--empty', 'data-contact': contact.id }, h('span', { class: 'contact__main' }, h('span', { class: 'contact__icon' }, ui.icon(contact.icon)), text));
    }
    const link = h('a', {
      class: 'contact__main', href: resolved.href, 'aria-label': `باز کردن ${contact.title}: ${resolved.display}`,
      target: resolved.external ? '_blank' : null, rel: resolved.external ? 'noopener noreferrer' : null,
    }, h('span', { class: 'contact__icon' }, ui.icon(contact.icon)), text, ui.icon(resolved.external ? 'external' : 'arrowEnd', 'contact__open'));

    const copy = h('button', { type: 'button', class: 'contact__copy', 'aria-label': `کپی ${contact.title}`, title: 'کپی', 'data-contact-copy': contact.id }, ui.icon('copy'));
    let timer = 0;
    copy.addEventListener('click', async () => {
      const ok = await ZO.utils.clipboard.copy(resolved.copy);
      clearTimeout(timer);
      copy.classList.toggle('is-done', ok);
      copy.replaceChildren(ui.icon(ok ? 'check' : 'copy'));
      announce(ok ? `${contact.title} کپی شد.` : 'کپی انجام نشد. لطفاً متن را دستی انتخاب و کپی کنید.', ok ? '' : 'danger');
      if (ok) timer = setTimeout(() => { copy.classList.remove('is-done'); copy.replaceChildren(ui.icon('copy')); }, FEEDBACK_MS);
    });
    return h('li', { class: 'contact', 'data-contact': contact.id }, link, copy);
  }

  function panelBody() {
    const { intro, contacts, contactsTitle } = ZO.config.support;
    const status = h('p', { class: 'support__status', role: 'status', 'aria-live': 'polite' });
    const announce = (message, tone) => { status.textContent = message; status.dataset.tone = tone; };
    const cards = contacts
      .map((contact) => ({ contact, resolved: ZO.utils.contacts.resolve(contact) }))
      .filter(({ contact, resolved }) => resolved || contact.showWhenEmpty)
      .map(({ contact, resolved }) => contactCard(contact, resolved, announce));
    return [
      h('div', { class: 'support__intro stack stack--sm' }, intro.map((paragraph) => h('p', null, paragraph))),
      h('section', { class: 'support__contacts', 'aria-labelledby': 'support-contacts-title' },
        h('h3', { id: 'support-contacts-title', class: 'sr-only' }, contactsTitle),
        cards.length ? h('ul', { class: 'contact-list plain' }, cards) : h('p', { class: 'muted' }, ZO.config.support.emptyLabel),
        status),
    ];
  }

  function open() {
    if (document.querySelector('dialog.support')) return;
    fab?.setAttribute('aria-expanded', 'true');
    ui.modal({
      title: ZO.config.support.title, className: 'support', closeOnBackdrop: true, animateExit: true, body: panelBody(),
      onClose: () => fab?.setAttribute('aria-expanded', 'false'),
    });
  }

  /** یک بار در شروع برنامه: دکمه شناور را به صفحه اضافه می‌کند */
  function init() {
    const { title } = ZO.config.support;
    fab = h('button', { type: 'button', class: 'support-fab', 'aria-label': title, 'aria-haspopup': 'dialog', 'aria-expanded': 'false', onClick: open },
      ui.icon('headset'), h('span', { class: 'support-fab__label', 'aria-hidden': 'true' }, 'پشتیبانی'));
    document.body.append(fab);
  }

  ZO.ui.support = { init, open };
})(globalThis.ZO);
