/* مسیریاب مبتنی بر hash (بدون نیاز به سرور) */
(function (ZO) {
  const routes = [];

  function add(pattern, options) {
    routes.push({ pattern, parts: pattern.split('/').filter(Boolean), ...options });
  }

  function match(hash) {
    const [path, search = ''] = String(hash || '').replace(/^#/, '').split('?');
    const parts = path.split('/').filter(Boolean);
    for (const route of routes) {
      if (route.parts.length !== parts.length) continue;
      const params = {};
      const ok = route.parts.every((segment, i) => {
        if (!segment.startsWith(':')) return segment === parts[i];
        try { params[segment.slice(1)] = decodeURIComponent(parts[i]); } catch { return false; }
        return true;
      });
      if (ok) return { route, params, query: Object.fromEntries(new URLSearchParams(search)) };
    }
    return null;
  }

  ZO.router = {
    add,
    match,
    go(hash) { if (location.hash !== hash) location.hash = hash; },
  };
})(globalThis.ZO);
