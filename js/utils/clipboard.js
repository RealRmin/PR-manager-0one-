(function (ZO) {
  /** کپی در کلیپ‌بورد؛ در مرورگرهای بدون Clipboard API به روش قدیمی برمی‌گردد. true یعنی واقعاً کپی شد. */
  async function copy(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* به روش جایگزین می‌رویم */ }
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
    // داخل دیالوگ مودال باید ضمیمه شود، وگرنه برای انتخاب غیرفعال است (inert)
    (document.querySelector('dialog[open]') || document.body).append(field);
    field.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    field.remove();
    return ok;
  }

  ZO.utils.clipboard = { copy };
})(globalThis.ZO);
