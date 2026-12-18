/* حرکت‌های وابسته به اسکرول: نمایش تدریجی، حالت اسکرول سربرگ و پرش نرم به بخش‌ها */
(function (ZO) {
    const TARGETS = ['.hero > *', '.section > h2', '.section__head', '.grid > *', '.steps > li', '.cta', '.section > div:not(.grid)',
    '.page > section', '.page > .card', '.page > .welcome', '.split > .stack > *', '.footer__cols > *'].join(',');
  const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let observer = null;

  /** پس از پایان حرکت، ویژگی‌ها برداشته می‌شوند تا روی hover و کشیدن کارت اثر نگذارند */
  function show(el) {
    observer?.unobserve(el);
    if (!el.hasAttribute('data-reveal') || el.classList.contains('is-revealed')) return;
    el.classList.add('is-revealed');
    const delay = parseFloat(el.style.getPropertyValue('--reveal-delay')) || 0;
    setTimeout(() => {
      el.removeAttribute('data-reveal');
      el.classList.remove('is-revealed');
      el.style.removeProperty('--reveal-delay');
    }, 700 + delay * 1000);
  }

  function reveal(root) {
    observer?.disconnect();
    observer = null;
    if (reduced() || !('IntersectionObserver' in globalThis)) return;
    observer = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) show(e.target); }), { threshold: 0 });
    const all = [...root.querySelectorAll(TARGETS)];
    const chosen = all.filter((el) => !all.some((other) => other !== el && other.contains(el))); // بدون تو در تو
    chosen.forEach((el) => {
      const index = [...el.parentElement.children].indexOf(el);
      el.style.setProperty('--reveal-delay', `${(index % 4) * 0.07}s`);
      el.setAttribute('data-reveal', '');
      observer.observe(el);
    });
  }

  const behavior = () => (reduced() ? 'auto' : 'smooth');

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return false;
    target.scrollIntoView({ behavior: behavior(), block: 'start' });
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    return true;
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: behavior() });
    document.getElementById('main')?.focus({ preventScroll: true });
  }

  /** یک بار در شروع برنامه */
  function init() {
    let queued = false;
    const update = () => {
      queued = false;
      document.documentElement.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    update();

    // تمرکز صفحه‌کلید روی بخشِ هنوز نمایش‌داده‌نشده
    document.addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-reveal]'); if (el) show(el); });
    window.addEventListener('beforeprint', () => document.querySelectorAll('[data-reveal]').forEach(show));
  }

  ZO.ui.motion = { init, reveal, scrollToSection, scrollToTop, reduced };
})(globalThis.ZO);
