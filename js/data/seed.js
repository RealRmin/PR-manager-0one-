/* داده نمایشی ساختگی. تاریخ‌ها نسبت به لحظه ساخت محاسبه می‌شوند. */
(function (ZO) {
  function createSeed(now = new Date()) {
    const ago = (days, hours = 0) => new Date(now.getTime() - (days * 24 + hours) * 3600e3).toISOString();
    const due = (days) => ZO.utils.format.dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));

    const user = (id, name, username, title, category, availability, skills, bio, extra = {}) => ({
      id, name, username, email: `${username}@zeroone.test`, title, category, availability, skills, bio,
      expertise: [], links: [], role: 'member', status: 'active', ...extra,
    });
    const users = [
      user('u1', 'سارا محمدی', 'demo', 'توسعه‌دهنده فرانت‌اند', 'dev', 'available', ['JavaScript', 'HTML/CSS', 'UI/UX'],
        'رابط‌های وب ساده و دسترس‌پذیر می‌سازم و به پروژه‌های آموزشی علاقه دارم.',
        { expertise: ['معماری فرانت‌اند', 'دسترس‌پذیری'], links: [{ label: 'وب‌سایت', url: 'https://example.com/sara' }] }),
      user('u2', 'امیر رضایی', 'amirr', 'توسعه‌دهنده بک‌اند', 'dev', 'busy', ['Python', 'Node.js', 'DevOps'], 'طراحی API و زیرساخت سرویس‌های کوچک تا متوسط.'),
      user('u3', 'نگار کریمی', 'negark', 'طراح محصول', 'designer', 'available', ['UI/UX', 'Figma'], 'از پژوهش کاربر تا سیستم طراحی.'),
      user('u4', 'کیان احمدی', 'kian', 'مهندس یادگیری ماشین', 'data', 'available', ['Python', 'یادگیری ماشین', 'تحلیل داده'], 'مدل‌های کاربردی برای متن فارسی.'),
      user('u5', 'مریم حسینی', 'maryam', 'مدیر محصول', 'product', 'busy', ['مدیریت محصول', 'تحلیل داده'], 'تیم‌ها را حول مسئله درست هم‌سو می‌کنم.'),
      user('u6', 'پارسا نوری', 'parsa', 'توسعه‌دهنده موبایل', 'dev', 'available', ['Flutter', 'JavaScript'], 'اپلیکیشن‌های چندسکویی با تمرکز بر تجربه روان.'),
      user('u7', 'الناز صادقی', 'elnaz', 'تولیدکننده محتوا', 'content', 'unavailable', ['تولید محتوا'], 'روایت‌گری محصول و مستندسازی.'),
      user('u8', 'رضا قاسمی', 'rezag', 'مهندس سخت‌افزار و IoT', 'dev', 'available', ['Arduino', 'Python', 'امنیت'], 'از برد آزمایشی تا نمونه قابل نصب.'),
    ];

    const project = (id, title, category, status, ownerId, memberIds, skills, roles, summary, days, extra = {}) => ({
      id, title, category, status, ownerId, memberIds, skills, roles, summary, createdAt: ago(days),
      description: `${summary} این پروژه در مرحله‌ای است که هر عضو تیم اثر مستقیم روی خروجی دارد. جزئیات کار در فضای پروژه ثبت و پیگیری می‌شود.`,
      goals: ['ساخت نسخه اولیه قابل استفاده', 'دریافت بازخورد از ده کاربر واقعی', 'مستندسازی برای عضوهای تازه'],
      featured: false, hidden: false, updates: [], activity: [], files: [], ...extra,
    });
    const projects = [
      project('p1', 'سامانه نوبت‌دهی کلینیک محلی', 'web', 'active', 'u1', ['u1', 'u2', 'u3'], ['JavaScript', 'Node.js', 'UI/UX'], ['تست‌کننده', 'نویسنده مستندات'],
        'رزرو آنلاین نوبت برای کلینیک‌های کوچک با پیامک یادآوری.', 40, {
          featured: true,
          updates: [{ id: 'up1', authorId: 'u1', text: 'طراحی صفحه رزرو نهایی شد و پیاده‌سازی آغاز شده است.', at: ago(2) }],
          activity: [{ id: 'a1', userId: 'u3', text: 'فایل طراحی صفحه رزرو را اضافه کرد', at: ago(2) }, { id: 'a2', userId: 'u2', text: 'API فهرست پزشکان را به بازبینی فرستاد', at: ago(0, 5) }],
          files: [{ id: 'f1', name: 'booking-wireframes.pdf', by: 'u3', at: ago(2) }, { id: 'f2', name: 'api-contract.md', by: 'u2', at: ago(6) }],
        }),
      project('p2', 'دستیار جست‌وجوی متن فارسی', 'ai', 'recruiting', 'u4', ['u4', 'u5'], ['Python', 'یادگیری ماشین'], ['توسعه‌دهنده فرانت‌اند', 'مهندس داده'],
        'جست‌وجوی معنایی در اسناد فارسی برای تیم‌های کوچک.', 12, { featured: true }),
      project('p3', 'اپلیکیشن امانت کتاب محله', 'mobile', 'recruiting', 'u6', ['u6'], ['Flutter', 'UI/UX'], ['طراح رابط کاربری', 'توسعه‌دهنده بک‌اند'],
        'همسایه‌ها کتاب‌هایشان را به هم امانت می‌دهند.', 6, { featured: true }),
      project('p4', 'سیستم طراحی متن‌باز راست‌به‌چپ', 'design', 'active', 'u3', ['u3', 'u1'], ['Figma', 'HTML/CSS', 'UI/UX'], ['طراح رابط کاربری'],
        'مجموعه مؤلفه‌های آماده و مستند برای محصولات فارسی.', 70),
      project('p5', 'گلخانه هوشمند آموزشی', 'iot', 'recruiting', 'u8', ['u8'], ['Arduino', 'Python'], ['توسعه‌دهنده وب', 'مستندساز'],
        'پایش دما و رطوبت با داشبورد ساده برای مدارس.', 20),
      project('p6', 'بازی معمایی صفر و یک', 'game', 'paused', 'u6', ['u6', 'u7'], ['Unity', 'تولید محتوا'], ['طراح مرحله'],
        'آموزش منطق دودویی در قالب معما.', 95),
      project('p7', 'آرشیو تجربه پروژه‌های دانشجویی', 'education', 'completed', 'u5', ['u5', 'u7', 'u1'], ['مدیریت محصول', 'تولید محتوا'], [],
        'ثبت درس‌آموخته‌های تیم‌های دانشجویی به شکل قابل جست‌وجو.', 180),
      project('p8', 'داشبورد مصرف انرژی خانه', 'web', 'recruiting', 'u2', ['u2'], ['JavaScript', 'تحلیل داده'], ['توسعه‌دهنده فرانت‌اند'],
        'نمایش روند مصرف برق و پیشنهاد صرفه‌جویی.', 3),
      project('p9', 'راهنمای امنیت برای کسب‌وکار کوچک', 'education', 'active', 'u8', ['u8', 'u7'], ['امنیت', 'تولید محتوا'], ['ویراستار'],
        'چک‌لیست‌های کوتاه و عملی امنیت دیجیتال.', 30),
    ];

    const task = (id, projectId, title, status, priority, assigneeId, dueIn, description = '') =>
      ({ id, projectId, title, status, priority, assigneeId, due: dueIn == null ? '' : due(dueIn), description, createdAt: ago(10) });
    const tasks = [
      task('t1', 'p1', 'پیاده‌سازی فرم رزرو نوبت', 'progress', 'high', 'u1', 2, 'فرم سه‌مرحله‌ای با اعتبارسنجی شماره موبایل.'),
      task('t2', 'p1', 'API فهرست پزشکان', 'review', 'medium', 'u2', 1),
      task('t3', 'p1', 'طراحی صفحه تأیید نوبت', 'done', 'medium', 'u3', -3),
      task('t4', 'p1', 'متن پیامک یادآوری', 'todo', 'low', 'u1', 6),
      task('t5', 'p1', 'آزمون دسترس‌پذیری با صفحه‌خوان', 'backlog', 'medium', '', null),
      task('t6', 'p1', 'رفع خطای انتخاب تاریخ', 'todo', 'urgent', 'u1', -1),
      task('t7', 'p1', 'طرح پایگاه داده', 'done', 'high', 'u2', -12),
      task('t8', 'p4', 'مستندسازی مؤلفه دکمه', 'progress', 'medium', 'u1', 4),
      task('t9', 'p4', 'توکن‌های فاصله‌گذاری', 'done', 'low', 'u3', -8),
      task('t10', 'p2', 'جمع‌آوری اسناد آزمایشی', 'todo', 'high', 'u4', 8),
      task('t11', 'p7', 'انتشار نسخه نهایی آرشیو', 'done', 'medium', 'u5', -100),
    ];

    const portfolio = [
      { id: 'w1', userId: 'u1', title: 'وب‌سایت جشنواره دانشجویی', description: 'طراحی و پیاده‌سازی صفحه ثبت‌نام با بار بازدید بالا.', tech: ['HTML/CSS', 'JavaScript'], link: 'https://example.com/festival', achievement: 'برگزیده بخش تجربه کاربری' },
      { id: 'w2', userId: 'u1', title: 'کیت فرم‌های دسترس‌پذیر', description: 'مجموعه فرم قابل استفاده با صفحه‌کلید.', tech: ['JavaScript'], link: '', achievement: '' },
      { id: 'w3', userId: 'u3', title: 'بازطراحی اپ کتابخانه', description: 'پژوهش کاربر و نمونه تعاملی.', tech: ['Figma'], link: '', achievement: '' },
    ];

    const msg = (id, senderId, text, days, hours) => ({ id, senderId, text, at: ago(days, hours) });
    const conversations = [
      { id: 'c1', participantIds: ['u1', 'u2'], readAt: { u1: ago(1) }, messages: [
        msg('m1', 'u1', 'امیر، API پزشکان آماده است؟', 0, 8), msg('m2', 'u2', 'بله، فرستادمش برای بازبینی.', 0, 5)] },
      { id: 'c2', participantIds: ['u1', 'u3'], readAt: { u1: ago(0) }, messages: [
        msg('m3', 'u3', 'طرح صفحه تأیید را گذاشتم در فایل‌های پروژه.', 2, 0), msg('m4', 'u1', 'عالی شد، ممنون.', 1, 20)] },
      { id: 'c3', participantIds: ['u1', 'u5'], readAt: { u1: ago(0) }, messages: [] },
    ];

    const note = (id, category, text, link, days, hours, read) => ({ id, userId: 'u1', category, text, link, at: ago(days, hours), read });
    const notifications = [
      note('n1', 'collab', 'پارسا نوری درخواست پیوستن به «سامانه نوبت‌دهی کلینیک محلی» داده است.', '#/projects/p1', 0, 3, false),
      note('n2', 'message', 'پیام تازه‌ای از امیر رضایی دارید.', '#/messages/c1', 0, 5, false),
      note('n3', 'task', 'مهلت «رفع خطای انتخاب تاریخ» گذشته است.', '#/projects/p1/workspace/board', 0, 9, false),
      note('n4', 'follow', 'نگار کریمی شما را دنبال کرد.', '#/people/u3', 3, 0, true),
      note('n5', 'system', 'به نسخه پیش‌نمایش ZERO ONE PROJECTS خوش آمدید.', '#/dashboard', 9, 0, true),
    ];

    return {
      version: 1,
      users, projects, tasks, portfolio, conversations, notifications,
      follows: [
        { userId: 'u1', type: 'user', targetId: 'u3' }, { userId: 'u3', type: 'user', targetId: 'u1' },
        { userId: 'u4', type: 'user', targetId: 'u1' }, { userId: 'u1', type: 'project', targetId: 'p2' },
      ],
      requests: [{ id: 'r1', projectId: 'p1', userId: 'u6', role: 'تست‌کننده', message: 'می‌توانم تست موبایل را بر عهده بگیرم.', status: 'pending', at: ago(0, 3) }],
      reports: [
        { id: 'rp1', subject: 'پروژه «بازی معمایی صفر و یک»', reason: 'توضیحات قدیمی و گمراه‌کننده', reporterId: 'u4', status: 'open', at: ago(1) },
        { id: 'rp2', subject: 'پیام یک کاربر ناشناس', reason: 'تبلیغ نامرتبط', reporterId: 'u3', status: 'open', at: ago(4) },
      ],
      moderation: [
        { id: 'md1', title: 'به‌روزرسانی پروژه گلخانه', excerpt: 'اولین برد آزمایشی روشن شد!', authorId: 'u8', status: 'pending' },
        { id: 'md2', title: 'نمونه‌کار تازه', excerpt: 'طراحی هویت بصری یک رویداد محلی.', authorId: 'u3', status: 'pending' },
      ],
    };
  }

  ZO.data.createSeed = createSeed;
})(globalThis.ZO);
