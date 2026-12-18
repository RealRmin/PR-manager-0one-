(function (ZO) {
  const { store } = ZO;
  const { normalize } = ZO.utils.format;
  const userById = (id) => store.db.users.find((u) => u.id === id);
  const now = () => new Date().toISOString();

  function find(id) {
    const project = store.db.projects.find((p) => p.id === id);
    const me = ZO.services.auth.currentSync();
    if (!project || (project.hidden && project.ownerId !== me?.id)) throw new Error('این پروژه پیدا نشد.');
    return project;
  }

  function progressOf(project) {
    const tasks = store.db.tasks.filter((t) => t.projectId === project.id);
    if (!tasks.length) return project.status === 'completed' ? 100 : 0;
    return Math.round((tasks.filter((t) => t.status === 'done').length / tasks.length) * 100);
  }

  function enrich(project) {
    const me = ZO.services.auth.currentSync();
    const db = store.db;
    return {
      ...project,
      owner: userById(project.ownerId),
      members: project.memberIds.map(userById).filter(Boolean),
      progress: progressOf(project),
      isOwner: me?.id === project.ownerId,
      isMember: Boolean(me && project.memberIds.includes(me.id)),
      isFollowing: Boolean(me && db.follows.some((f) => f.userId === me.id && f.type === 'project' && f.targetId === project.id)),
      myRequest: me ? db.requests.find((r) => r.projectId === project.id && r.userId === me.id && r.status === 'pending') : null,
    };
  }

  function requireOwner(id) {
    const me = ZO.services.auth.require();
    const project = find(id);
    if (project.ownerId !== me.id) throw new Error('فقط مالک پروژه اجازه این کار را دارد.');
    return project;
  }

  function log(projectId, text) {
    const me = ZO.services.auth.require();
    const project = store.db.projects.find((p) => p.id === projectId);
    project?.activity.unshift({ id: store.id('a'), userId: me.id, text, at: now() });
  }

  const sorters = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    progress: (a, b) => b.progress - a.progress,
    team: (a, b) => b.memberIds.length - a.memberIds.length,
    title: (a, b) => a.title.localeCompare(b.title, 'fa'),
  };

  ZO.services.projects = {
    log,
    find,
    async list({ q = '', category = '', skill = '', status = '', role = '', sort = 'newest', featured = false, limit = Infinity } = {}) {
      const query = normalize(q);
      const all = store.db.projects
        .filter((p) => !p.hidden)
        .filter((p) => !category || p.category === category)
        .filter((p) => !skill || p.skills.includes(skill))
        .filter((p) => !status || p.status === status)
        .filter((p) => !role || p.roles.includes(role))
        .filter((p) => !featured || p.featured)
        .filter((p) => !query || normalize(`${p.title} ${p.summary} ${p.skills.join(' ')} ${p.roles.join(' ')}`).includes(query))
        .map(enrich)
        .sort(sorters[sort] || sorters.newest);
      return { total: all.length, items: all.slice(0, limit) };
    },
    async roles() {
      return [...new Set(store.db.projects.filter((p) => !p.hidden).flatMap((p) => p.roles))].sort((a, b) => a.localeCompare(b, 'fa'));
    },
    async mine() {
      const me = ZO.services.auth.require();
      return store.db.projects.filter((p) => p.memberIds.includes(me.id)).map(enrich);
    },
    async get(id) { return enrich(find(id)); },
    async save(data, id) {
      const me = ZO.services.auth.require();
      const fields = {
        title: data.title.trim(), summary: data.summary.trim(), description: data.description.trim(), category: data.category,
        status: data.status, skills: data.skills, roles: data.roles, goals: data.goals,
      };
      if (id) {
        Object.assign(requireOwner(id), fields);
        log(id, 'اطلاعات پروژه را ویرایش کرد');
      } else {
        id = store.id('p');
        store.db.projects.push({ id, ...fields, ownerId: me.id, memberIds: [me.id], createdAt: now(), featured: false, hidden: false, updates: [], activity: [], files: [] });
        log(id, 'پروژه را ایجاد کرد');
      }
      store.save();
      return id;
    },
    async remove(id) {
      requireOwner(id);
      this.purge(id);
    },
    /** حذف پروژه و داده‌های وابسته (بدون بررسی مجوز؛ برای مالک و پنل نمایشی مدیر) */
    purge(id) {
      const db = store.db;
      db.projects = db.projects.filter((p) => p.id !== id);
      db.tasks = db.tasks.filter((t) => t.projectId !== id);
      db.requests = db.requests.filter((r) => r.projectId !== id);
      db.follows = db.follows.filter((f) => !(f.type === 'project' && f.targetId === id));
      store.save();
    },
    async toggleFollow(id) {
      find(id);
      return ZO.services.people.toggleFollowTarget('project', id);
    },
    async requestJoin(id, { role, message }) {
      const me = ZO.services.auth.require();
      const project = find(id);
      if (project.memberIds.includes(me.id)) throw new Error('شما عضو این پروژه هستید.');
      if (store.db.requests.some((r) => r.projectId === id && r.userId === me.id && r.status === 'pending')) throw new Error('درخواست شما در انتظار بررسی است.');
      store.db.requests.push({ id: store.id('r'), projectId: id, userId: me.id, role, message: message.trim(), status: 'pending', at: now() });
      ZO.services.notifications.push(project.ownerId, 'collab', `${me.name} درخواست پیوستن به «${project.title}» داده است.`, `#/projects/${id}`);
      store.save();
    },
    async cancelRequest(id) {
      const me = ZO.services.auth.require();
      store.db.requests = store.db.requests.filter((r) => !(r.projectId === id && r.userId === me.id && r.status === 'pending'));
      store.save();
    },
    async requests(id) {
      requireOwner(id);
      return store.db.requests.filter((r) => r.projectId === id && r.status === 'pending').map((r) => ({ ...r, user: userById(r.userId) }));
    },
    async decide(requestId, accept) {
      const request = store.db.requests.find((r) => r.id === requestId);
      if (!request) throw new Error('درخواست پیدا نشد.');
      const project = requireOwner(request.projectId);
      request.status = accept ? 'accepted' : 'rejected';
      if (accept && !project.memberIds.includes(request.userId)) {
        project.memberIds.push(request.userId);
        log(project.id, `${userById(request.userId).name} را به تیم اضافه کرد`);
      }
      ZO.services.notifications.push(request.userId, 'collab', `درخواست شما برای «${project.title}» ${accept ? 'پذیرفته' : 'رد'} شد.`, `#/projects/${project.id}`);
      store.save();
    },
    async addUpdate(id, text) {
      const project = requireOwner(id);
      project.updates.unshift({ id: store.id('up'), authorId: project.ownerId, text: text.trim(), at: now() });
      log(id, 'به‌روزرسانی تازه‌ای منتشر کرد');
      store.save();
    },
    /** فقط نام فایل ثبت می‌شود؛ هیچ فایلی بارگذاری یا ارسال نمی‌شود */
    async addFile(id, name) {
      const me = ZO.services.auth.require();
      const project = find(id);
      if (!project.memberIds.includes(me.id)) throw new Error('فقط اعضای تیم می‌توانند تحویل‌دادنی ثبت کنند.');
      project.files.unshift({ id: store.id('f'), name: name.trim(), by: me.id, at: now() });
      log(id, `تحویل‌دادنی «${name.trim()}» را ثبت کرد`);
      store.save();
    },
  };
})(globalThis.ZO);
