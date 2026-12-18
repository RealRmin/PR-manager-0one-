(function (ZO) {
  const { h } = ZO.utils;
  const { ui } = ZO;
  let counter = 0;

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  /**
   * مودال بر پایه <dialog>؛ Esc و غیرفعال‌شدن بقیه صفحه را مرورگر مدیریت می‌کند و Tab درون مودال می‌چرخد.
   * className: کلاس اضافه برای ظاهر ویژه | closeOnBackdrop: کلیک بیرون از پنل ببندد
   * animateExit: خروج با حرکت کوتاه (در حالت کاهش حرکت فوری است). برای مودال‌های زنجیره‌ای خاموش بماند،
   * چون مودال بعدی باید پس از بسته‌شدن کامل قبلی باز شود تا بازگشت تمرکز درست کار کند.
   */
  ui.modal = function modal({ title, body, onClose, className = '', closeOnBackdrop = false, animateExit = false }) {
    const titleId = `modal-title-${++counter}`;
    const opener = document.activeElement;
    const dialog = h('dialog', { class: `modal${className ? ` ${className}` : ''}`, 'aria-labelledby': titleId });
    const finish = () => { if (dialog.open) dialog.close(); };
    const close = () => {
      if (!dialog.open || dialog.classList.contains('is-closing')) return;
      if (!animateExit || ui.motion.reduced()) { finish(); return; }
      dialog.classList.add('is-closing');
      dialog.addEventListener('animationend', (event) => { if (event.target === dialog && event.animationName === 'modal-out') finish(); });
      setTimeout(finish, 400); // اگر رویداد پایان حرکت نیامد
    };
    dialog.append(
      h('div', { class: 'modal__head' }, h('h2', { id: titleId }, title), ui.btn('بستن', { icon: 'x', iconOnly: true, variant: 'ghost', sm: true, onClick: close })),
      h('div', { class: 'modal__body' }, body),
    );
    if (animateExit) dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); }); // Esc
    // چرخش Tab: از آخرین کنترل به اولین و برعکس (به‌جای رفتن تمرکز به نوار مرورگر)
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length);
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    if (closeOnBackdrop) {
      // فقط وقتی فشردن و رها کردن هر دو روی پس‌زمینه باشد (نه کشیدن انتخاب متن از داخل پنل)
      let pressedOnBackdrop = false;
      dialog.addEventListener('pointerdown', (event) => { pressedOnBackdrop = event.target === dialog; });
      dialog.addEventListener('click', (event) => { if (event.target === dialog && pressedOnBackdrop) close(); pressedOnBackdrop = false; });
    }
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener?.isConnected) opener.focus();
      onClose?.();
    });
    document.body.append(dialog);
    dialog.showModal();
    return { close, dialog };
  };

  ui.confirm = function confirm({ title, message, confirmLabel = 'حذف' }) {
    return new Promise((resolve) => {
      let answer = false;
      const view = ui.modal({
        title,
        onClose: () => resolve(answer),
        body: [h('p', null, message), h('div', { class: 'row' },
          ui.btn(confirmLabel, { variant: 'danger', onClick: () => { answer = true; view.close(); } }),
          ui.btn('انصراف', { variant: 'secondary', onClick: () => view.close() }))],
      });
    });
  };

  ui.closeModals = () => document.querySelectorAll('dialog[open]').forEach((d) => d.close());

  ui.toast = function toast(message, tone = '') {
    const host = document.getElementById('toasts');
    const item = h('div', { class: `toast${tone ? ` toast--${tone}` : ''}` }, ui.icon(tone === 'danger' ? 'alert' : 'success'), h('span', null, message));
    host.append(item);
    setTimeout(() => item.remove(), 3500);
  };
})(globalThis.ZO);
