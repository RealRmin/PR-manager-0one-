(function (ZO) {
  const { store } = ZO;
  const REPLIES = ['دریافت شد، بررسی می‌کنم.', 'خیلی خوب، ممنون که خبر دادی.', 'تا فردا نتیجه را می‌فرستم.', 'بیا در فضای پروژه هم ثبتش کنیم.'];

  function view(conversation, meId) {
    const other = store.db.users.find((u) => u.id === conversation.participantIds.find((id) => id !== meId));
    const since = conversation.readAt[meId] || '';
    return {
      ...conversation,
      other,
      last: conversation.messages.at(-1) || null,
      unread: conversation.messages.filter((m) => m.senderId !== meId && m.at > since).length,
    };
  }

  function find(id) {
    const me = ZO.services.auth.require();
    const conversation = store.db.conversations.find((c) => c.id === id && c.participantIds.includes(me.id));
    if (!conversation) throw new Error('گفت‌وگو پیدا نشد.');
    return { me, conversation };
  }

  function add(conversation, senderId, text) {
    const message = { id: store.id('m'), senderId, text, at: new Date().toISOString() };
    conversation.messages.push(message);
    conversation.readAt[senderId] = message.at;
    store.save();
    return message;
  }

  ZO.services.messages = {
    async list(q = '') {
      const me = ZO.services.auth.require();
      const query = ZO.utils.format.normalize(q);
      return store.db.conversations
        .filter((c) => c.participantIds.includes(me.id))
        .map((c) => view(c, me.id))
        .filter((c) => !query || ZO.utils.format.normalize(`${c.other.name} ${c.messages.map((m) => m.text).join(' ')}`).includes(query))
        .sort((a, b) => (b.last?.at || '').localeCompare(a.last?.at || ''));
    },
    unreadCount() {
      const me = ZO.services.auth.currentSync();
      if (!me) return 0;
      return store.db.conversations.filter((c) => c.participantIds.includes(me.id)).reduce((sum, c) => sum + view(c, me.id).unread, 0);
    },
    async open(id) {
      const { me, conversation } = find(id);
      conversation.readAt[me.id] = new Date().toISOString();
      store.save();
      return view(conversation, me.id);
    },
    async send(id, text) {
      const { me, conversation } = find(id);
      const body = String(text).trim();
      if (!body) throw new Error('متن پیام خالی است.');
      return add(conversation, me.id, body.slice(0, 1000));
    },
    /** پاسخ ساختگی طرف مقابل */
    async simulateReply(id) {
      const { me, conversation } = find(id);
      const other = view(conversation, me.id).other;
      return add(conversation, other.id, REPLIES[conversation.messages.length % REPLIES.length]);
    },
    async start(userId) {
      const me = ZO.services.auth.require();
      if (userId === me.id) throw new Error('نمی‌توانید به خودتان پیام بدهید.');
      let conversation = store.db.conversations.find((c) => c.participantIds.includes(me.id) && c.participantIds.includes(userId));
      if (!conversation) {
        conversation = { id: store.id('c'), participantIds: [me.id, userId], readAt: {}, messages: [] };
        store.db.conversations.push(conversation);
        store.save();
      }
      return conversation.id;
    },
  };
})(globalThis.ZO);
