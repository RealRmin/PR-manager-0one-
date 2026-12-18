(function (ZO) {
  const { store } = ZO;
  const mine = () => {
    const user = ZO.services.auth.require();
    return store.db.notifications.filter((n) => n.userId === user.id);
  };

  ZO.services.notifications = {
    /** ثبت اعلان برای یک کاربر (ذخیره را فراخواننده انجام می‌دهد) */
    push(userId, category, text, link) {
      store.db.notifications.push({ id: store.id('n'), userId, category, text, link, at: new Date().toISOString(), read: false });
    },
    async list(category = '') {
      return mine().filter((n) => !category || n.category === category).sort((a, b) => b.at.localeCompare(a.at));
    },
    unreadCount() {
      return ZO.services.auth.currentSync() ? mine().filter((n) => !n.read).length : 0;
    },
    async setRead(id, read = true) {
      const item = mine().find((n) => n.id === id);
      if (item) { item.read = read; store.save(); }
    },
    async markAllRead() {
      mine().forEach((n) => { n.read = true; });
      store.save();
    },
  };
})(globalThis.ZO);
