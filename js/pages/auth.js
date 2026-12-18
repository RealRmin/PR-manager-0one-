(function (ZO) {
  const { h } = ZO.utils;
  const { rules } = ZO.utils.validation;
  const { ui } = ZO;
  const auth = () => ZO.services.auth;

  const notice = () => h('p', { class: 'alert alert--info' }, ui.icon('info'), 'ورود نمایشی و محلی است و امنیت واقعی ندارد. رمز واقعی خود را وارد نکنید؛ رمز عبور ذخیره نمی‌شود.');
  const shell = (title, ...children) => h('div', { class: 'auth card' },
    h('div', { class: 'auth__brand' },
      ui.logoTile(),
      h('strong', { class: 'eyebrow' }, 'ZERO ONE PROJECTS'),
      h('p', { class: 'muted small' }, 'پروژه پیدا کنید، تیم بسازید و دستاوردتان را نمایش دهید.'),
      ui.reference()),
    h('div', { class: 'auth__form stack' }, h('h1', null, title), notice(), children));
  const nextTarget = (query) => (query.next?.startsWith('#/') ? query.next : '#/dashboard');
  const alreadyIn = () => ui.empty('شما وارد شده‌اید', null, ui.btn('رفتن به داشبورد', { href: '#/dashboard' }), 'h1');

  ZO.pages.login = async function login({ query }) {
    if (auth().currentSync()) return alreadyIn();
    const form = ui.form({
      submitLabel: 'ورود',
      fields: [
        { name: 'email', label: 'ایمیل', type: 'email', autocomplete: 'email' },
        { name: 'password', label: 'رمز عبور', type: 'password', autocomplete: 'off', hint: 'حداقل ۸ نویسه (هر رمز نمایشی)' },
      ],
      schema: { email: [rules.required, rules.email], password: [rules.required, rules.min(8)] },
      onSubmit: async ({ email, password }) => {
        const user = await auth().login(email, password);
        ui.toast(`خوش آمدید، ${user.name}`);
        ZO.router.go(nextTarget(query));
      },
    });
    return shell('ورود', form,
      ui.btn('پر کردن حساب آزمایشی', { variant: 'secondary', icon: 'user', onClick: () => {
        form.controls.email.value = auth().DEMO_EMAIL;
        form.controls.password.value = 'demo-pass-123';
        form.requestSubmit();
      } }),
      h('div', { class: 'row row--between small' }, h('a', { href: '#/forgot' }, 'فراموشی رمز عبور'), h('a', { href: '#/register' }, 'ساخت حساب تازه')));
  };

  ZO.pages.register = async function register() {
    if (auth().currentSync()) return alreadyIn();
    return shell('ثبت‌نام', ui.form({
      submitLabel: 'ساخت حساب نمایشی',
      fields: [
        { name: 'name', label: 'نام و نام خانوادگی', autocomplete: 'name' },
        { name: 'username', label: 'نام کاربری (انگلیسی)', ltr: true, autocomplete: 'username' },
        { name: 'email', label: 'ایمیل', type: 'email', autocomplete: 'email' },
        { name: 'password', label: 'رمز عبور', type: 'password', autocomplete: 'off' },
        { name: 'confirm', label: 'تکرار رمز عبور', type: 'password', autocomplete: 'off' },
        { name: 'accept', label: 'می‌دانم این حساب فقط نمایشی است.', type: 'checkbox' },
      ],
      schema: {
        name: [rules.required, rules.min(3), rules.max(60)],
        username: [rules.required, rules.username],
        email: [rules.required, rules.email],
        password: [rules.required, rules.min(8)],
        confirm: [rules.required, rules.match('password', 'تکرار رمز با رمز یکسان نیست.')],
        accept: [rules.accepted],
      },
      onSubmit: async (data) => {
        await auth().register(data);
        ui.toast('حساب نمایشی ساخته شد.');
        ZO.router.go('#/dashboard');
      },
    }), h('p', { class: 'small' }, 'حساب دارید؟ ', h('a', { href: '#/login' }, 'ورود')));
  };

  ZO.pages.forgot = async function forgot() {
    const result = h('p', { class: 'alert alert--success', role: 'status', hidden: true });
    return shell('بازیابی رمز عبور', ui.form({
      submitLabel: 'ارسال پیوند بازیابی',
      fields: [{ name: 'email', label: 'ایمیل', type: 'email', autocomplete: 'email' }],
      schema: { email: [rules.required, rules.email] },
      onSubmit: async () => {
        result.textContent = 'اگر حسابی با این ایمیل باشد، پیوند بازیابی ارسال می‌شد. (پیش‌نمایش: هیچ ایمیلی فرستاده نشد.)';
        result.hidden = false;
      },
    }), result, h('p', { class: 'small' }, h('a', { href: '#/login' }, 'بازگشت به ورود')));
  };
})(globalThis.ZO);
