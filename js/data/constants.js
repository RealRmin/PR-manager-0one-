(function (ZO) {
  ZO.data.constants = {
    categories: { web: 'وب', mobile: 'موبایل', ai: 'هوش مصنوعی', design: 'طراحی', iot: 'اینترنت اشیا', game: 'بازی', education: 'آموزش' },
    professions: { dev: 'توسعه‌دهنده', designer: 'طراح', product: 'مدیر محصول', data: 'داده و هوش مصنوعی', content: 'محتوا و بازاریابی' },
    projectStatus: { recruiting: ['در حال عضوگیری', 'info'], active: ['فعال', 'success'], paused: ['متوقف', 'warning'], completed: ['تکمیل‌شده', ''] },
    availability: { available: ['آماده همکاری', 'success'], busy: ['مشغول', 'warning'], unavailable: ['فعلاً در دسترس نیست', ''] },
    priorities: { low: ['کم', ''], medium: ['متوسط', 'info'], high: ['زیاد', 'warning'], urgent: ['فوری', 'danger'] },
    columns: { backlog: 'Backlog', todo: 'To Do', progress: 'In Progress', review: 'Review', done: 'Done' },
    columnsFa: { backlog: 'انباشته', todo: 'برای انجام', progress: 'در حال انجام', review: 'بازبینی', done: 'انجام‌شده' },
    notificationCategories: { collab: 'همکاری', task: 'وظایف', message: 'پیام', follow: 'دنبال‌کردن', system: 'سیستم' },
    skills: ['JavaScript', 'HTML/CSS', 'Python', 'Node.js', 'UI/UX', 'Figma', 'Flutter', 'یادگیری ماشین', 'تحلیل داده', 'مدیریت محصول', 'تولید محتوا', 'امنیت', 'DevOps', 'Arduino', 'Unity'],
  };
})(globalThis.ZO);
