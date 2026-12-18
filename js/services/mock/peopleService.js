(function (ZO) {
  const { store } = ZO;
  const { normalize } = ZO.utils.format;

  function enrich(user) {
    const db = store.db;
    const me = ZO.services.auth.currentSync();
    const projects = db.projects.filter((p) => !p.hidden && p.memberIds.includes(user.id));
    const collaborators = new Set(projects.flatMap((p) => p.memberIds).filter((id) => id !== user.id));
    return {
      ...user,
      projects,
      stats: {
        projects: projects.length,
        collaborations: collaborators.size,
        followers: db.follows.filter((f) => f.type === 'user' && f.targetId === user.id).length,
        portfolio: db.portfolio.filter((w) => w.userId === user.id).length,
      },
      isMe: me?.id === user.id,
      isFollowing: Boolean(me && db.follows.some((f) => f.userId === me.id && f.type === 'user' && f.targetId === user.id)),
    };
  }

  function toggleFollow(type, targetId) {
    const me = ZO.services.auth.require();
    const db = store.db;
    const index = db.follows.findIndex((f) => f.userId === me.id && f.type === type && f.targetId === targetId);
    if (index >= 0) db.follows.splice(index, 1);
    else {
      db.follows.push({ userId: me.id, type, targetId });
      if (type === 'user') ZO.services.notifications.push(targetId, 'follow', `${me.name} شما را دنبال کرد.`, `#/people/${me.id}`);
    }
    store.save();
    return index < 0;
  }

  ZO.services.people = {
    toggleFollowTarget: toggleFollow,
    async list({ q = '', skill = '', category = '', availability = '' } = {}) {
      const query = normalize(q);
      return store.db.users
        .filter((u) => u.status === 'active')
        .filter((u) => !skill || u.skills.includes(skill))
        .filter((u) => !category || u.category === category)
        .filter((u) => !availability || u.availability === availability)
        .filter((u) => !query || normalize(`${u.name} ${u.username} ${u.title} ${u.skills.join(' ')}`).includes(query))
        .map(enrich)
        .sort((a, b) => b.stats.followers - a.stats.followers || a.name.localeCompare(b.name, 'fa'));
    },
    async get(id) {
      const user = store.db.users.find((u) => u.id === id);
      if (!user) throw new Error('این عضو پیدا نشد.');
      return enrich(user);
    },
    async toggleFollow(id) {
      if (id === ZO.services.auth.require().id) throw new Error('نمی‌توانید خودتان را دنبال کنید.');
      return toggleFollow('user', id);
    },
    async updateProfile(data) {
      const me = ZO.services.auth.require();
      const links = [];
      for (const [label, value] of [['وب‌سایت', data.website], ['GitHub', data.github], ['LinkedIn', data.linkedin]]) {
        const url = value ? ZO.utils.validation.safeUrl(value) : null;
        if (url) links.push({ label, url });
      }
      Object.assign(me, {
        name: data.name.trim(), title: data.title.trim(), bio: data.bio.trim(), category: data.category,
        availability: data.availability, skills: data.skills, expertise: data.expertise, links,
      });
      store.save();
      return me;
    },
  };
})(globalThis.ZO);
