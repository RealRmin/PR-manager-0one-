/* عملیات مدیریتی کاملاً ساختگی است و هیچ کنترل دسترسی واقعی ندارد. */
(function (ZO) {
  const { store } = ZO;
  const userById = (id) => store.db.users.find((u) => u.id === id);
  const pick = (list, id) => {
    ZO.services.auth.require();
    const item = list.find((x) => x.id === id);
    if (!item) throw new Error('مورد پیدا نشد.');
    return item;
  };

  ZO.services.admin = {
    async stats() {
      const db = store.db;
      return {
        users: db.users.length,
        projects: db.projects.length,
        tasks: db.tasks.length,
        openReports: db.reports.filter((r) => r.status === 'open').length,
        pending: db.moderation.filter((m) => m.status === 'pending').length,
        byCategory: Object.entries(ZO.data.constants.categories)
          .map(([key, label]) => ({ label, count: db.projects.filter((p) => p.category === key).length })),
      };
    },
    async users() { return [...store.db.users]; },
    async projects() { return store.db.projects.map((p) => ({ ...p, owner: userById(p.ownerId) })); },
    async reports() { return store.db.reports.map((r) => ({ ...r, reporter: userById(r.reporterId) })); },
    async queue() { return store.db.moderation.map((m) => ({ ...m, author: userById(m.authorId) })); },
    async toggleUser(id) {
      const user = pick(store.db.users, id);
      if (id === ZO.services.auth.require().id) throw new Error('نمی‌توانید حساب خودتان را تعلیق کنید.');
      user.status = user.status === 'active' ? 'suspended' : 'active';
      store.save();
    },
    async toggleProject(id, flag) {
      const project = pick(store.db.projects, id);
      if (!['featured', 'hidden'].includes(flag)) throw new Error('عملیات نامعتبر است.');
      project[flag] = !project[flag];
      store.save();
    },
    async removeProject(id) {
      pick(store.db.projects, id);
      ZO.services.projects.purge(id);
    },
    async setReport(id, status) { pick(store.db.reports, id).status = status; store.save(); },
    async setModeration(id, status) { pick(store.db.moderation, id).status = status; store.save(); },
  };
})(globalThis.ZO);
