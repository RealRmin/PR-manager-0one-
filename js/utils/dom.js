/* ساخت امن DOM: متن کاربر فقط به‌صورت text node درج می‌شود؛ هیچ‌جا innerHTML نداریم. */
(function (ZO) {
  function append(el, child) {
    if (child == null || child === false) return;
    if (Array.isArray(child)) { child.forEach((c) => append(el, c)); return; }
    el.append(child instanceof Node ? child : String(child));
  }

  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    const late = {};
    for (const [key, value] of Object.entries(props || {})) {
      if (value == null || value === false) continue;
      if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
      else if (key === 'value' || key === 'checked') late[key] = value;
      else el.setAttribute(key, value === true ? '' : value);
    }
    append(el, children);
    Object.assign(el, late); // مقدار select پس از افزودن گزینه‌ها
    return el;
  }

  ZO.utils.h = h;
})(globalThis.ZO);
