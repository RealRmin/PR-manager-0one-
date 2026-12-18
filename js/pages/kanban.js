/* وظایف: فرم، جزئیات، تخته کانبان و فهرست */
(function (ZO) {
  const { h, format } = ZO.utils;
  const { rules } = ZO.utils.validation;
  const { ui } = ZO;
  const C = ZO.data.constants;
  const tasks = () => ZO.services.tasks;

  function taskForm(project, task, status = 'todo') {
    ui.formModal({
      title: task ? 'ویرایش وظیفه' : 'وظیفه تازه',
      submitLabel: 'ذخیره وظیفه',
      success: 'وظیفه ذخیره شد.',
      values: task || { status, priority: 'medium', assigneeId: '' },
      fields: [
        { name: 'title', label: 'عنوان' },
        { name: 'description', label: 'توضیحات', type: 'textarea' },
        { name: 'status', label: 'وضعیت', type: 'select', options: Object.entries(C.columnsFa) },
        { name: 'priority', label: 'اولویت', type: 'select', options: Object.entries(C.priorities).map(([k, v]) => [k, v[0]]) },
        { name: 'assigneeId', label: 'مسئول', type: 'select', options: [['', 'بدون مسئول'], ...project.members.map((m) => [m.id, m.name])] },
        { name: 'due', label: 'مهلت', type: 'date' },
      ],
      schema: { title: [rules.required, rules.max(100)], description: [rules.max(1000)] },
      onSubmit: (data) => tasks().save(project.id, data, task?.id),
    });
  }

  async function removeTask(task) {
    if (!await ui.confirm({ title: 'حذف وظیفه', message: `«${task.title}» حذف شود؟` })) return false;
    return ui.run(() => tasks().remove(task.id), 'وظیفه حذف شد.');
  }

  function taskDetails(project, task) {
    const row = (label, value) => h('li', null, h('span', { class: 'muted' }, label), value);
    const view = ui.modal({
      title: task.title,
      body: [
        h('p', null, task.description || 'توضیحی ثبت نشده است.'),
        h('ul', { class: 'list' },
          row('وضعیت', C.columnsFa[task.status]),
          row('اولویت', ui.priority(task.priority)),
          row('مسئول', task.assignee?.name || 'بدون مسئول'),
          row('مهلت', task.due ? format.date(task.due) : 'ندارد')),
        h('div', { class: 'row' },
          ui.btn('ویرایش', { icon: 'edit', onClick: () => { view.close(); taskForm(project, task); } }),
          ui.btn('حذف', { variant: 'danger', icon: 'trash', onClick: () => { view.close(); removeTask(task); } })),
      ],
    });
  }

  const dueLabel = (task) => {
    if (!task.due) return null;
    const late = task.status !== 'done' && format.isOverdue(task.due);
    return late ? ui.badge(`گذشته: ${format.date(task.due)}`, 'danger') : h('span', { class: 'small muted' }, format.date(task.due));
  };

  const move = (id, status) => ui.run(() => tasks().move(id, status));

  function card(project, task) {
    const node = h('li', { class: 'card task-card', draggable: 'true', 'data-task': task.id },
      h('button', { type: 'button', class: 'task-card__title', 'data-key': `open-${task.id}`, onClick: () => taskDetails(project, task) }, task.title),
      h('div', { class: 'row' }, ui.priority(task.priority), dueLabel(task)),
      h('div', { class: 'row row--between' },
        task.assignee ? h('span', { class: 'row small' }, ui.avatar(task.assignee, 'sm'), task.assignee.name) : h('span', { class: 'small muted' }, 'بدون مسئول'),
        ui.btn(`ویرایش ${task.title}`, { icon: 'edit', iconOnly: true, variant: 'ghost', sm: true, onClick: () => taskForm(project, task) })),
      // جایگزین دسترس‌پذیر برای کشیدن و رها کردن (صفحه‌کلید و لمسی)
      h('select', { class: 'input', 'aria-label': `انتقال «${task.title}» به ستون`, 'data-key': `move-${task.id}`, value: task.status, onChange: (e) => move(task.id, e.target.value) },
        Object.entries(C.columnsFa).map(([k, v]) => h('option', { value: k }, `ستون: ${v}`))));
    node.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', task.id);
      e.dataTransfer.effectAllowed = 'move';
      node.classList.add('is-dragging');
    });
    node.addEventListener('dragend', () => node.classList.remove('is-dragging'));
    return node;
  }

  function column(project, status, items) {
    const node = h('section', { class: 'kanban__col', 'data-status': status, 'aria-label': C.columns[status] },
      h('div', { class: 'row row--between' },
        h('h3', null, h('bdi', null, C.columns[status]), h('span', { class: 'muted small' }, ` (${format.num(items.length)})`)),
        ui.btn(`افزودن وظیفه به ${C.columnsFa[status]}`, { icon: 'plus', iconOnly: true, variant: 'ghost', sm: true, onClick: () => taskForm(project, null, status) })),
      h('span', { class: 'small muted' }, C.columnsFa[status]),
      h('ul', { class: 'stack stack--sm', role: 'list' }, items.map((t) => card(project, t))));
    node.addEventListener('dragover', (e) => { e.preventDefault(); node.classList.add('is-over'); });
    node.addEventListener('dragleave', (e) => { if (!node.contains(e.relatedTarget)) node.classList.remove('is-over'); });
    node.addEventListener('drop', (e) => {
      e.preventDefault();
      node.classList.remove('is-over');
      const id = e.dataTransfer.getData('text/plain');
      if (ZO.store.db.tasks.some((t) => t.id === id && t.projectId === project.id)) move(id, status);
    });
    return node;
  }

  ZO.pages.kanban = async function kanban(project) {
    const items = await tasks().list(project.id);
    return h('div', { class: 'stack' },
      h('div', { class: 'row row--between' },
        h('p', { class: 'muted small' }, 'کارت‌ها را بکشید و رها کنید، یا از فهرست «ستون» روی هر کارت استفاده کنید.'),
        ui.btn('وظیفه تازه', { icon: 'plus', onClick: () => taskForm(project) })),
      h('div', { class: 'kanban', 'data-keep-scroll': 'kanban' }, Object.keys(C.columns).map((s) => column(project, s, items.filter((t) => t.status === s)))));
  };

  ZO.pages.taskList = async function taskList(project) {
    const items = await tasks().list(project.id);
    const order = Object.keys(C.columns);
    items.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
    return ui.card(null,
      h('div', { class: 'row row--between' }, h('h2', null, 'وظایف'), ui.btn('وظیفه تازه', { icon: 'plus', onClick: () => taskForm(project) })),
      ui.list(items.map((t) => h('li', { 'data-task': t.id },
        h('input', { type: 'checkbox', checked: t.status === 'done', 'aria-label': `تکمیل ${t.title}`, 'data-key': `done-${t.id}`, onChange: (e) => move(t.id, e.target.checked ? 'done' : 'todo') }),
        h('div', { class: 'list__main' },
          h('button', { type: 'button', class: `task-card__title${t.status === 'done' ? ' is-done' : ''}`, onClick: () => taskDetails(project, t) }, t.title),
          h('div', { class: 'small muted' }, `${C.columnsFa[t.status]} · ${t.assignee?.name || 'بدون مسئول'}`)),
        h('div', { class: 'row' }, dueLabel(t), ui.priority(t.priority),
          ui.btn(`ویرایش ${t.title}`, { icon: 'edit', iconOnly: true, variant: 'ghost', sm: true, onClick: () => taskForm(project, t) }),
          ui.btn(`حذف ${t.title}`, { icon: 'trash', iconOnly: true, variant: 'ghost', sm: true, onClick: () => removeTask(t) })))), 'هنوز وظیفه‌ای ساخته نشده است.'));
  };
})(globalThis.ZO);
