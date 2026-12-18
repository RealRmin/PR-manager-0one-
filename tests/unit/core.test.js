/* اجرا: node --test tests/unit/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
// همان ترتیب index.html، بدون فایل‌های وابسته به DOM
const FILES = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1])
  .filter((f) => /core\/|utils\/(format|validation|contacts)|config\/|data\/|services\/|router\//.test(f));

function load({ blocked = false } = {}) {
  const data = new Map();
  const context = vm.createContext({
    URL, URLSearchParams, Intl, console,
    localStorage: {
      getItem: (k) => { if (blocked) throw new Error('blocked'); return data.has(k) ? data.get(k) : null; },
      setItem: (k, v) => { if (blocked) throw new Error('blocked'); data.set(k, String(v)); },
      removeItem: (k) => { if (blocked) throw new Error('blocked'); data.delete(k); },
    },
  });
  for (const file of FILES) vm.runInContext(read(file), context, { filename: file });
  return { ZO: context.ZO, data };
}
const signedIn = async (email = 'demo@zeroone.test') => {
  const env = load();
  await env.ZO.services.auth.login(email, 'demo-pass-123');
  return env;
};
const plain = (x) => JSON.parse(JSON.stringify(x));
const project = { title: 'پروژه آزمایشی', summary: 'خلاصه', description: 'توضیح کامل پروژه آزمایشی', category: 'web', status: 'recruiting', skills: ['JavaScript'], roles: ['طراح'], goals: [] };

test('نرمال‌سازی جست‌وجوی فارسی', () => {
  const { normalize } = load().ZO.utils.format;
  assert.equal(normalize('كاربر  يك'), 'کاربر یک');
  assert.equal(normalize('نیم\u200cفاصله ۱۲٣'), 'نیم فاصله 123');
});

test('اعتبارسنجی و پیوند امن', () => {
  const { rules, validate, safeUrl } = load().ZO.utils.validation;
  assert.equal(safeUrl('javascript:alert(1)'), null);
  assert.equal(safeUrl('data:text/html,x'), null);
  assert.equal(safeUrl('https://example.com'), 'https://example.com/');
  const errors = validate({ email: 'bad', password: 'abcdefgh', confirm: 'x' }, { email: [rules.required, rules.email], confirm: [rules.match('password', 'm')] });
  assert.deepEqual(Object.keys(errors), ['email', 'confirm']);
});

test('ورود، خروج و عدم ذخیره رمز', async () => {
  const { ZO, data } = load();
  const { auth } = ZO.services;
  await assert.rejects(auth.login('nobody@zeroone.test', 'demo-pass-123'));
  await assert.rejects(auth.login(auth.DEMO_EMAIL, 'short'));
  await auth.register({ name: 'کاربر نو', username: 'newbie', email: 'New@zeroone.test', password: 'super-secret-99' });
  assert.equal(auth.currentSync().email, 'new@zeroone.test');
  assert.ok(![...data.values()].join('').includes('super-secret-99'));
  await assert.rejects(auth.register({ name: 'x', username: 'newbie', email: 'other@zeroone.test' }));
  await auth.logout();
  assert.equal(auth.currentSync(), null);
});

test('فیلتر، جست‌وجو و صفحه‌بندی پروژه', async () => {
  const { projects } = load().ZO.services;
  const all = await projects.list();
  assert.equal(all.total, 9);
  assert.equal((await projects.list({ limit: 6 })).items.length, 6);
  assert.equal((await projects.list({ category: 'ai' })).total, 1);
  assert.equal((await projects.list({ q: 'گلخانه' })).items[0].id, 'p5');
  assert.equal((await projects.list({ role: 'ویراستار' })).items[0].id, 'p9');
  assert.ok((await projects.list({ featured: true })).items.every((p) => p.featured));
});

test('ساخت پروژه، مجوز مالک و ماندگاری', async () => {
  const { ZO } = await signedIn();
  const id = await ZO.services.projects.save(project);
  ZO.store.reload();
  assert.equal((await ZO.services.projects.get(id)).isOwner, true);
  await assert.rejects(ZO.services.projects.save(project, 'p2'));
  await ZO.services.projects.remove(id);
  await assert.rejects(ZO.services.projects.get(id));
});

test('وظایف: ساخت، جابه‌جایی، پیشرفت و حذف', async () => {
  const { ZO } = await signedIn();
  const { tasks, projects } = ZO.services;
  const id = await projects.save(project);
  await tasks.save(id, { title: 'کار', description: '', status: 'todo', priority: 'low', assigneeId: '', due: '' });
  const [task] = await tasks.list(id);
  await tasks.move(task.id, 'done');
  ZO.store.reload();
  assert.equal((await projects.get(id)).progress, 100);
  await assert.rejects(tasks.move(task.id, 'nope'));
  await assert.rejects(tasks.save(id, { title: 'کار', description: '', status: 'todo', priority: 'low', assigneeId: 'u2', due: '' }), /عضو تیم/);
  await assert.rejects(tasks.save('p2', { title: 'x', description: '', assigneeId: '' }), /اعضای تیم/);
  await tasks.remove(task.id);
  assert.equal((await tasks.list(id)).length, 0);
});

test('درخواست همکاری: ثبت، تکراری و پذیرش', async () => {
  const { ZO } = await signedIn();
  const { projects } = ZO.services;
  await projects.requestJoin('p3', { role: 'طراح', message: 'سلام، علاقه‌مندم' });
  await assert.rejects(projects.requestJoin('p3', { role: 'طراح', message: 'دوباره' }));
  await projects.decide('r1', true);
  assert.ok((await projects.get('p1')).memberIds.includes('u6'));
});

test('دنبال‌کردن، پروفایل و جست‌وجوی افراد', async () => {
  const { ZO } = await signedIn();
  const { people } = ZO.services;
  assert.equal(await people.toggleFollow('u4'), true);
  assert.equal(await people.toggleFollow('u4'), false);
  await assert.rejects(people.toggleFollow('u1'));
  await people.updateProfile({ name: 'سارا', title: 't', bio: '', category: 'dev', availability: 'busy', skills: [], expertise: [], website: 'javascript:x', github: 'https://github.com/x', linkedin: '' });
  assert.deepEqual(plain((await people.get('u1')).links.map((l) => l.label)), ['GitHub']);
  assert.equal((await people.list({ q: 'نگار' })).length, 1);
});

test('نمونه‌کار: فقط مالک', async () => {
  const { ZO } = await signedIn();
  const { portfolio } = ZO.services;
  await portfolio.save({ title: 't', description: 'd', tech: [], link: '', achievement: '' });
  assert.equal((await portfolio.list('u1')).length, 3);
  await assert.rejects(portfolio.remove('w3'));
  await assert.rejects(portfolio.save({ title: 't', description: 'd', tech: [], link: 'javascript:1', achievement: '' }));
});

test('پیام و اعلان', async () => {
  const { ZO } = await signedIn();
  const { messages, notifications } = ZO.services;
  assert.equal(messages.unreadCount(), 1);
  await messages.open('c1');
  assert.equal(messages.unreadCount(), 0);
  await assert.rejects(messages.send('c1', '   '));
  await messages.send('c1', 'سلام');
  await messages.simulateReply('c1');
  assert.equal((await messages.open('c1')).messages.length, 4);
  assert.equal(await messages.start('u2'), 'c1');
  assert.equal(notifications.unreadCount(), 3);
  await notifications.markAllRead();
  assert.equal(notifications.unreadCount(), 0);
});

test('مدیریت نمایشی: پنهان‌سازی و تعلیق', async () => {
  const { ZO } = await signedIn();
  const { admin, projects, people } = ZO.services;
  await admin.toggleProject('p2', 'hidden');
  assert.equal((await projects.list()).total, 8);
  await admin.toggleUser('u2');
  assert.equal((await people.list()).length, 7);
  await assert.rejects(admin.toggleUser('u1'));
});

test('مسیریاب', () => {
  const { router } = load().ZO;
  router.add('/projects/:id/workspace/:tab', {});
  const found = router.match('#/projects/p1/workspace/board?x=1');
  assert.deepEqual(plain([found.params, found.query]), [{ id: 'p1', tab: 'board' }, { x: '1' }]);
  assert.equal(router.match('#/nope'), null);
  assert.equal(router.match('#/projects/%E0%A4%A/workspace/a'), null);
});

test('حافظه مسدود: برنامه در حافظه موقت کار می‌کند', async () => {
  const { ZO } = load({ blocked: true });
  await ZO.services.auth.login('demo@zeroone.test', 'demo-pass-123');
  assert.equal(ZO.services.auth.currentSync().id, 'u1');
});

test('توکن‌ها با پالت هماهنگ‌اند و رنگی بیرون از tokens.css نیست', () => {
  const tokens = read('css/tokens.css');
  const palette = JSON.parse(read('assets/brand/brand-palette.json'));
  for (const c of palette.colors) assert.ok(tokens.includes(`${c.token}: ${c.hex};`), c.token);
  for (const file of fs.readdirSync(path.join(root, 'css')).filter((f) => f !== 'tokens.css')) {
    assert.doesNotMatch(read(`css/${file}`), /#[0-9a-fA-F]{3,8}\b(?![-\w])|rgba?\(/, file);
  }
});

test('همه ارجاع‌های index.html وجود دارند و innerHTML استفاده نشده', () => {
  for (const [, ref] of read('index.html').matchAll(/(?:src|href)="([^"#]+)"/g)) {
    // تنها منبع بیرونی مجاز: فونت فارسی Vazirmatn
    if (ref.startsWith('http')) assert.match(ref, /^https:\/\/fonts\.googleapis\.com\/css2\?family=Vazirmatn/);
    else assert.ok(fs.existsSync(path.join(root, ref)), ref);
  }
  for (const file of fs.readdirSync(path.join(root, 'css'))) {
    for (const [, ref] of read(`css/${file}`).matchAll(/url\("([^"]+)"\)/g)) assert.ok(fs.existsSync(path.join(root, 'css', ref)), ref);
  }
  for (const file of fs.readdirSync(path.join(root, 'js'), { recursive: true }).filter((f) => f.endsWith('.js'))) {
    assert.doesNotMatch(read(`js/${file}`), /\.innerHTML|insertAdjacentHTML|document\.write/, file);
  }
});

test('دارایی‌های رسمی و آیکون‌ها', () => {
  const logo = read('assets/brand/zero-one-logo.svg');
  assert.match(logo, /viewBox="0 0 68 73"/);
  assert.ok(fs.statSync(path.join(root, 'assets/brand/01.ico')).size > 1000);
  // هر آیکونی که در کد خواسته می‌شود باید تعریف شده باشد
  const icons = read('js/components/icons.js');
  const defined = new Set([...icons.matchAll(/^ {4}(\w+): \[/gm)].map((m) => m[1]));
  for (const file of fs.readdirSync(path.join(root, 'js'), { recursive: true }).filter((f) => f.endsWith('.js'))) {
    for (const [, name] of read(`js/${file}`).matchAll(/(?:ui\.icon\(|icon: )'(\w+)'/g)) assert.ok(defined.has(name), `${file}: ${name}`);
  }
});

test('تبدیل راه‌های ارتباطی: پیوند امن و رد مقدار نامعتبر', () => {
  const { resolve } = load().ZO.utils.contacts;
  const r = (type, value) => resolve({ type, value });
  assert.deepEqual(plain(r('telegram', '@Example_Support')), { href: 'https://t.me/Example_Support', display: '@Example_Support', copy: '@Example_Support', external: true });
  assert.equal(r('telegram', 'https://t.me/example_support').href, 'https://t.me/example_support');
  assert.equal(r('telegram', 't.me/example_support').href, 'https://t.me/example_support');
  assert.equal(r('telegram', 'https://evil.example/example_support'), null);
  assert.equal(r('telegram', 'http://t.me/example_support'), null);
  assert.equal(r('telegram', 'javascript:alert(1)'), null);
  assert.equal(r('telegram', 'ab'), null);
  assert.equal(r('email', 'support@example.com').href, 'mailto:support@example.com');
  assert.equal(r('email', 'a b@example.com'), null);
  assert.equal(r('phone', '+98 21 1234 5678').href, 'tel:+982112345678');
  assert.equal(r('phone', '۰۲۱-۱۲۳۴۵۶۷۸').href, 'tel:02112345678');
  assert.equal(r('phone', 'call me'), null);
  assert.equal(r('url', 'https://example.com/help').display, 'example.com/help');
  assert.equal(r('url', 'javascript:alert(1)'), null);
  assert.equal(r('url', 'data:text/html,x'), null);
  for (const empty of ['', '   ', null, undefined]) assert.equal(r('email', empty), null);
  assert.equal(resolve({ type: 'unknown', value: 'x' }), null);
  assert.equal(resolve(null), null);
});

test('پیکربندی پشتیبانی: ساختار درست و بدون مقدار نامعتبر یا ساختگی', () => {
  const { ZO } = load();
  const { support } = ZO.config;
  assert.equal(support.title, 'پشتیبانی و ارتباط با ما');
  assert.equal(support.intro.length, 4);
  assert.ok(support.intro[0].startsWith('رضایت و آرامش خاطر کاربران'));
  const ids = support.contacts.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('telegram') && ids.includes('email'));
  const icons = read('js/components/icons.js');
  for (const c of support.contacts) {
    assert.ok(['telegram', 'email', 'phone', 'url'].includes(c.type), c.id);
    assert.ok(new RegExp(`\\b${c.icon}:`).test(icons), `آیکون ${c.icon}`);
    assert.equal(typeof c.showWhenEmpty, 'boolean');
    // مقدار پرشده باید معتبر باشد؛ مقدار ناقص یا خراب نباید به‌صورت خاموش منتشر شود
    if (c.value) assert.notEqual(ZO.utils.contacts.resolve(c), null, `مقدار نامعتبر برای ${c.id}`);
  }
});

test('پیکربندی بخش‌ها: هر شناسه یک بخش واقعی در سورس صفحه است', () => {
  const { ZO } = load();
  const sources = ['js/pages/landing.js', 'js/components/layout.js'].map(read).join('\n');
  for (const [pattern, list] of Object.entries(ZO.config.sections)) {
    assert.ok(list.length >= 2, pattern);
    assert.equal(new Set(list.map((x) => x.id)).size, list.length, 'شناسه تکراری');
    for (const { id, label } of list) {
      assert.ok(label && label.trim(), `برچسب ${id}`);
      assert.ok(sources.includes(`'${id}'`), `بخش «${id}» در صفحه وجود ندارد`);
    }
  }
});

test('دکمه شناور بازگشت به بالا کاملاً حذف شده است', () => {
  const all = ['js', 'css'].flatMap((dir) => fs.readdirSync(path.join(root, dir), { recursive: true }).filter((f) => /\.(js|css)$/.test(f)).map((f) => read(path.join(dir, f)))).join('\n');
  assert.ok(!/to-top|toTop\b|is-visible/.test(all), 'بقایای دکمه قدیمی');
});
