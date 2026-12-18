(function (ZO) {
  const { store } = ZO;

  function findOwn(id) {
    const me = ZO.services.auth.require();
    const item = store.db.portfolio.find((w) => w.id === id && w.userId === me.id);
    if (!item) throw new Error('این نمونه‌کار پیدا نشد.');
    return item;
  }

  ZO.services.portfolio = {
    async list(userId) { return store.db.portfolio.filter((w) => w.userId === userId); },
    async save(data, id) {
      const me = ZO.services.auth.require();
      const link = data.link ? ZO.utils.validation.safeUrl(data.link) : '';
      if (link === null) throw new Error('نشانی پیوند معتبر نیست.');
      const fields = { title: data.title.trim(), description: data.description.trim(), tech: data.tech, link, achievement: data.achievement.trim() };
      if (id) Object.assign(findOwn(id), fields);
      else store.db.portfolio.unshift({ id: store.id('w'), userId: me.id, ...fields });
      store.save();
    },
    async remove(id) {
      findOwn(id);
      store.db.portfolio = store.db.portfolio.filter((w) => w.id !== id);
      store.save();
    },
  };
})(globalThis.ZO);
