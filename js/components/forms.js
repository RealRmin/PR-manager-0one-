(function (ZO) {
  const { h, format } = ZO.utils;
  const { validate } = ZO.utils.validation;
  const { ui } = ZO;
  let uid = 0;

  const splitList = (text) => [...new Set(String(text).split(/[,،\n]/).map((s) => s.trim()).filter(Boolean))].slice(0, 12);

  function buildControl(field, id, value) {
    const common = { id, name: field.name, class: 'input', autocomplete: field.autocomplete, 'data-ltr': field.ltr };
    if (field.type === 'textarea') return h('textarea', { ...common, rows: 4, value: value ?? '' });
    if (field.type === 'list') return h('input', { ...common, type: 'text', value: (value || []).join('، ') });
    if (field.type === 'select') {
      return h('select', { ...common, value: value ?? field.options[0]?.[0] ?? '' }, field.options.map(([v, label]) => h('option', { value: v }, label)));
    }
    if (field.type === 'checkbox') return h('input', { id, name: field.name, type: 'checkbox', checked: Boolean(value) });
    return h('input', { ...common, type: field.type || 'text', value: value ?? '' });
  }

  /**
   * فرم عمومی با اعتبارسنجی درون‌خطی.
   * onSubmit می‌تواند خطا پرتاب کند؛ پیام آن بالای دکمه نشان داده می‌شود.
   */
  ui.form = function form({ fields, schema = {}, values = {}, submitLabel, onSubmit, footer }) {
    const controls = {};
    const errorBoxes = {};
    const alert = h('div', { class: 'alert alert--danger', role: 'alert', hidden: true });
    const submit = ui.btn(submitLabel, { type: 'submit' });

    const rows = fields.map((field) => {
      const id = `f-${++uid}`;
      const control = buildControl(field, id, values[field.name]);
      controls[field.name] = control;
      const error = h('span', { class: 'field__error', id: `${id}-error`, hidden: true });
      errorBoxes[field.name] = error;

      if (field.type === 'checkbox') return h('div', { class: 'field' }, h('label', { class: 'check' }, control, field.label), error);

      let wrapped = control;
      if (field.type === 'password') {
        const toggle = ui.btn('نمایش یا پنهان کردن رمز عبور', { variant: 'secondary', icon: 'eye', iconOnly: true, pressed: false, onClick: () => {
          const show = control.type === 'password';
          control.type = show ? 'text' : 'password';
          control.setAttribute('data-ltr', '');
          toggle.replaceChildren(ui.icon(show ? 'eyeOff' : 'eye'));
          toggle.setAttribute('aria-pressed', String(show));
        } });
        wrapped = h('div', { class: 'field__control' }, control, toggle);
      }

      let hint = field.hint ? h('span', { class: 'field__hint' }, field.hint) : null;
      if (field.type === 'date') {
        hint = h('span', { class: 'field__hint' });
        const sync = () => { hint.textContent = control.value ? `تاریخ شمسی: ${format.date(control.value)}` : 'تقویم مرورگر میلادی است؛ معادل شمسی اینجا نمایش داده می‌شود.'; };
        control.addEventListener('input', sync);
        sync();
      }
      if (field.type === 'list' && !hint) hint = h('span', { class: 'field__hint' }, 'موارد را با ویرگول جدا کنید.');

      return h('div', { class: 'field' }, h('label', { for: id }, field.label), wrapped, hint, error);
    });

    const element = h('form', { class: 'form', novalidate: true }, rows, alert, submit, footer);

    const read = () => Object.fromEntries(fields.map((field) => {
      const control = controls[field.name];
      if (field.type === 'checkbox') return [field.name, control.checked];
      if (field.type === 'list') return [field.name, splitList(control.value)];
      return [field.name, control.value];
    }));

    function showErrors(errors) {
      for (const field of fields) {
        const message = errors[field.name] || '';
        const control = controls[field.name];
        const box = errorBoxes[field.name];
        box.textContent = message;
        box.hidden = !message;
        control.setAttribute('aria-invalid', String(Boolean(message)));
        if (message) control.setAttribute('aria-describedby', box.id); else control.removeAttribute('aria-describedby');
      }
    }

    element.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      alert.hidden = true;
      const data = read();
      const errors = validate(data, schema);
      showErrors(errors);
      const first = fields.find((f) => errors[f.name]);
      if (first) { controls[first.name].focus(); return; }
      submit.disabled = true;
      const spinner = ui.icon('loader');
      submit.prepend(spinner);
      try {
        await onSubmit(data, element);
      } catch (error) {
        alert.textContent = error.message;
        alert.hidden = false;
      } finally {
        spinner.remove();
        submit.disabled = false;
      }
    });

    element.controls = controls;
    return element;
  };

  /** فرم داخل مودال؛ پس از موفقیت بسته و صفحه تازه می‌شود */
  ui.formModal = function formModal({ title, success, onSubmit, ...options }) {
    const view = ui.modal({
      title,
      body: ui.form({
        ...options,
        onSubmit: async (data) => {
          const result = await onSubmit(data);
          view.close();
          if (success) ui.toast(success);
          if (typeof result === 'string') ZO.router.go(result);
          else await ZO.app.refresh();
        },
      }),
    });
    return view;
  };
})(globalThis.ZO);
