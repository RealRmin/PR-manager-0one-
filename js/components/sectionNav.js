/*
 * نشانگر عمودی بخش‌های صفحه: خط نازک + نقطه برای هر بخش واقعی.
 * فهرست بخش‌ها از ZO.config.sections می‌آید (کلید: الگوی مسیر).
 * تشخیص بخش فعال: IntersectionObserver روی ناحیه بالای ۴۵٪ نمای دید؛ بدون scroll-jacking و بدون حلقه انیمیشن.
 */
(function (ZO) {
  const { h } = ZO.utils;
  const { ui } = ZO;
  const ACTIVATION = 0.45; // بخشی فعال است که لبه بالایش از این نسبتِ ارتفاع پنجره بالاتر رفته باشد
  const LOCK_FALLBACK_MS = 1500;
  let current = null;

  function unmount() {
    current?.dispose();
    current = null;
    document.body.classList.remove('has-secnav');
  }

  /** @param {string} pattern الگوی مسیر؛ @param {Element} root ریشه‌ای که بخش‌ها در آن است */
  function mount(pattern, root) {
    unmount();
    const defs = ZO.config.sections?.[pattern];
    if (!defs) return;
    const items = defs.map((def) => ({ ...def, el: document.getElementById(def.id) })).filter((item) => item.el); // فقط بخش‌های واقعی
    if (items.length < 2) return;

    let active = -1;
    let locked = false;
    let pin = null; // نقطه‌ای که کاربر کلیک کرده؛ تا اولین حرکت بعدی اسکرول فعال می‌ماند (مثلاً بخش یکی‌مانده‌به‌آخر که به خط فعال‌سازی نمی‌رسد)
    let lockTimer = 0;
    const last = items.length - 1;

    const buttons = items.map((item, index) => h('button', {
      type: 'button', class: 'secnav__dot', 'data-section': item.id, 'aria-label': item.label, onClick: () => go(index),
    }, h('span', { class: 'secnav__label', 'aria-hidden': 'true' }, item.label)));
    const fill = h('span', { class: 'secnav__fill' });
    const nav = h('nav', { class: 'secnav', 'aria-label': 'بخش‌های صفحه' },
      h('span', { class: 'secnav__track', 'aria-hidden': 'true' }, fill),
      h('ol', { class: 'secnav__list plain' }, buttons.map((button) => h('li', null, button))));

    function setActive(index) {
      if (index === active) return;
      active = index;
      buttons.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
        button.classList.toggle('is-passed', i < index);
      });
      fill.style.setProperty('--progress', String(last ? index / last : 0));
    }

    function measure() {
      if (locked) return;
      if (pin && Math.abs(window.scrollY - pin.y) < 4) { setActive(pin.index); return; }
      pin = null;
      const line = window.innerHeight * ACTIVATION;
      let index = 0;
      items.forEach((item, i) => { if (item.el.getBoundingClientRect().top <= line) index = i; });
      if (Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2) index = last; // انتهای صفحه
      setActive(index);
    }

    function unlock() {
      clearTimeout(lockTimer);
      window.removeEventListener('scrollend', unlock);
      locked = false;
      if (pin) pin.y = window.scrollY;
      measure();
    }

    function go(index) {
      setActive(index);
      pin = { index, y: -1 };
      locked = true; // تا پایان اسکرول نرم، نقطه‌های میانی چشمک نمی‌زنند
      clearTimeout(lockTimer);
      window.addEventListener('scrollend', unlock, { once: true });
      lockTimer = setTimeout(unlock, ui.motion.reduced() ? 120 : LOCK_FALLBACK_MS);
      ui.motion.scrollToSection(items[index].id);
    }

    // سنجه انتهای صفحه: عنصر یک‌پیکسلی در آخر محتوا
    const sentinel = h('div', { class: 'secnav-sentinel', 'aria-hidden': 'true' });
    root.append(sentinel);
    const supported = 'IntersectionObserver' in window;
    const sectionObserver = supported ? new IntersectionObserver(measure, { rootMargin: `0px 0px -${(1 - ACTIVATION) * 100}% 0px` }) : null;
    const endObserver = supported ? new IntersectionObserver(measure) : null;
    endObserver?.observe(sentinel);
    items.forEach((item) => sectionObserver?.observe(item.el));
    window.addEventListener('resize', measure);
    if (!supported) window.addEventListener('scroll', measure, { passive: true }); // مرورگر بسیار قدیمی

    measure();
    document.body.append(nav);
    document.body.classList.add('has-secnav');
    requestAnimationFrame(() => nav.classList.add('is-ready')); // گذارها پس از وضعیت اولیه فعال می‌شوند

    current = {
      dispose() {
        sectionObserver?.disconnect();
        endObserver?.disconnect();
        window.removeEventListener('resize', measure);
        window.removeEventListener('scroll', measure);
        window.removeEventListener('scrollend', unlock);
        clearTimeout(lockTimer);
        nav.remove();
        sentinel.remove();
      },
    };
  }

  ZO.ui.sectionNav = { mount, unmount };
})(globalThis.ZO);
