(function (ZO) {
  const { store } = ZO;

  function requireMember(projectId) {
    const me = ZO.services.auth.require();
    const project = ZO.services.projects.find(projectId);
    if (!project.memberIds.includes(me.id)) throw new Error('فقط اعضای تیم می‌توانند وظایف را تغییر دهند.');
    return project;
  }

  function findTask(id) {
    const task = store.db.tasks.find((t) => t.id === id);
    if (!task) throw new Error('وظیفه پیدا نشد.');
    return task;
  }

  const withAssignee = (task) => ({ ...task, assignee: store.db.users.find((u) => u.id === task.assigneeId) || null });

  ZO.services.tasks = {
    async list(projectId) {
      return store.db.tasks.filter((t) => t.projectId === projectId).map(withAssignee);
    },
    async mine() {
      const me = ZO.services.auth.require();
      return store.db.tasks
        .filter((t) => t.assigneeId === me.id && t.status !== 'done')
        .map((t) => ({ ...withAssignee(t), project: store.db.projects.find((p) => p.id === t.projectId) }))
        .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    },
    async save(projectId, data, id) {
      const me = ZO.services.auth.require();
      const project = requireMember(projectId);
      if (data.assigneeId && !project.memberIds.includes(data.assigneeId)) throw new Error('مسئول وظیفه باید عضو تیم باشد.');
      const fields = {
        title: data.title.trim(), description: data.description.trim(), status: data.status,
        priority: data.priority, assigneeId: data.assigneeId, due: data.due,
      };
      const previous = id ? findTask(id).assigneeId : '';
      if (id) Object.assign(findTask(id), fields);
      else store.db.tasks.push({ id: store.id('t'), projectId, createdAt: new Date().toISOString(), ...fields });
      if (fields.assigneeId && fields.assigneeId !== previous && fields.assigneeId !== me.id) {
        ZO.services.notifications.push(fields.assigneeId, 'task', `وظیفه «${fields.title}» به شما سپرده شد.`, `#/projects/${projectId}/workspace/board`);
      }
      ZO.services.projects.log(projectId, `وظیفه «${fields.title}» را ${id ? 'ویرایش' : 'ایجاد'} کرد`);
      store.save();
    },
    async move(id, status) {
      const task = findTask(id);
      requireMember(task.projectId);
      if (!ZO.data.constants.columns[status]) throw new Error('وضعیت نامعتبر است.');
      if (task.status === status) return;
      task.status = status;
      ZO.services.projects.log(task.projectId, `«${task.title}» را به «${ZO.data.constants.columnsFa[status]}» برد`);
      store.save();
    },
    async remove(id) {
      const task = findTask(id);
      requireMember(task.projectId);
      store.db.tasks = store.db.tasks.filter((t) => t.id !== id);
      ZO.services.projects.log(task.projectId, `وظیفه «${task.title}» را حذف کرد`);
      store.save();
    },
  };
})(globalThis.ZO);
