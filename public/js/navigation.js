export const routes = ['home', 'tutor', 'explore', 'passport'];

export function routeFromHash(hash) {
  const requested = hash?.slice(1);
  return routes.includes(requested) ? requested : 'home';
}

export function createNavigation(browser, document, onChange) {
  const views = new Map(routes.map((route) => [route, document.querySelector('#screen-' + route)]));
  let current = null;

  function show(route, { write = true, focus = true } = {}) {
    if (!views.has(route)) return;
    const previous = current;
    current = route;
    if (write && browser.location?.hash !== '#' + route) browser.history?.pushState(null, '', '#' + route);
    for (const [name, view] of views) {
      view.hidden = name !== route;
      const link = document.querySelector('#nav-' + name);
      if (name === route) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (previous !== route && focus) {
      views.get(route).focus();
      browser.scrollTo?.(0, 0);
    }
    if (previous !== route) onChange?.(route, previous);
  }

  for (const route of routes) {
    document.querySelector('#nav-' + route).addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(route);
    });
  }
  const restore = () => show(routeFromHash(browser.location?.hash), { write: false });
  browser.addEventListener?.('popstate', restore);
  browser.addEventListener?.('hashchange', () => {
    if (browser.location?.hash !== '#main-content') restore();
  });
  show(routeFromHash(browser.location?.hash), { write: false, focus: false });
  return { get current() { return current; }, show };
}
