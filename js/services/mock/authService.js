/* احراز هویت نمایشی: رمز عبور نه ذخیره می‌شود و نه بررسی واقعی دارد. */
(function (ZO) {
  const { store } = ZO;
  const clean = (email) => String(email || '').trim().toLowerCase();

  function currentSync() {
    const session = store.session;
    return (session && store.db.users.find((u) => u.id === session.userId && u.status === 'active')) || null;
  }

  /** کاربر جاری؛ اگر وارد نشده باشد خطا می‌دهد. برای استفاده سرویس‌ها */
  function require_() {
    const user = currentSync();
    if (!user) throw new Error('برای این کار ابتدا وارد شوید.');
    return user;
  }

  ZO.services.auth = {
    DEMO_EMAIL: 'demo@zeroone.test',
    currentSync,
    require: require_,
    async login(email, password) {
      const user = store.db.users.find((u) => u.email === clean(email));
      if (!user) throw new Error('حسابی با این ایمیل یافت نشد.');
      if (String(password).length < 8) throw new Error('رمز عبور نمایشی باید حداقل ۸ نویسه باشد.');
      if (user.status !== 'active') throw new Error('این حساب نمایشی تعلیق شده است.');
      store.session = { userId: user.id, at: new Date().toISOString() };
      return user;
    },
    async register({ name, username, email }) {
      const db = store.db;
      if (db.users.some((u) => u.email === clean(email))) throw new Error('این ایمیل قبلاً ثبت شده است.');
      if (db.users.some((u) => u.username.toLowerCase() === username.trim().toLowerCase())) throw new Error('این نام کاربری گرفته شده است.');
      const user = {
        id: store.id('u'), name: name.trim(), username: username.trim(), email: clean(email), title: 'عضو تازه', category: 'dev',
        availability: 'available', skills: [], expertise: [], bio: '', links: [], role: 'member', status: 'active',
      };
      db.users.push(user);
      store.save();
      store.session = { userId: user.id, at: new Date().toISOString() };
      return user;
    },
    async logout() { store.session = null; },
  };
})(globalThis.ZO);
