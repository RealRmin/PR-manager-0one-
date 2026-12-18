/*
 * وضعیت برنامه و ماندگاری محلی. فقط سرویس‌های ماک باید مستقیم با store کار کنند.
 * localStorage احراز هویت امن نیست و فقط برای پیش‌نمایش است.
 */
(function (ZO) {
  const DB_KEY = 'zo:db:v1';
  const SESSION_KEY = 'zo:session:v1';
  const memory = new Map();

  const storage = {
    get(key) {
      try {
        const raw = globalThis.localStorage.getItem(key);
        if (raw !== null) return JSON.parse(raw);
      } catch { /* حافظه مسدود یا داده خراب: از حافظه موقت استفاده می‌شود */ }
      return memory.has(key) ? JSON.parse(memory.get(key)) : null;
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      memory.set(key, raw);
      try { globalThis.localStorage.setItem(key, raw); } catch { /* فقط در حافظه می‌ماند */ }
    },
    remove(key) {
      memory.delete(key);
      try { globalThis.localStorage.removeItem(key); } catch { /* بی‌اثر */ }
    },
  };

  let db = null;
  const isValid = (data) => data && data.version === 1 && Array.isArray(data.users) && Array.isArray(data.projects);

  ZO.store = {
    get db() {
      if (!db) {
        const saved = storage.get(DB_KEY);
        db = isValid(saved) ? saved : ZO.data.createSeed();
      }
      return db;
    },
    save() { storage.set(DB_KEY, this.db); },
    reload() { db = null; },
    reset() { storage.remove(DB_KEY); storage.remove(SESSION_KEY); db = null; },
    get session() { return storage.get(SESSION_KEY); },
    set session(value) { if (value) storage.set(SESSION_KEY, value); else storage.remove(SESSION_KEY); },
    id: (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  };
})(globalThis.ZO);
