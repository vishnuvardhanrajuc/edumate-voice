import assert from 'node:assert/strict';
import test from 'node:test';
import { createNavigation, routeFromHash, routes } from '../public/js/navigation.js';

test('navigation restores deep links, focus, and back/forward routes', () => {
  const browser = new EventTarget();
  browser.location = { hash: '#explore' };
  const pushes = [];
  browser.history = { pushState(_state, _title, hash) { pushes.push(hash); browser.location.hash = hash; } };
  const elements = new Map();
  for (const route of routes) {
    for (const prefix of ['#screen-', '#nav-']) {
      const element = new EventTarget();
      element.attributes = new Map();
      element.setAttribute = (name, value) => element.attributes.set(name, value);
      element.removeAttribute = (name) => element.attributes.delete(name);
      element.focus = () => { element.focused = true; };
      elements.set(prefix + route, element);
    }
  }
  const changes = [];
  const nav = createNavigation(browser, { querySelector: (id) => elements.get(id) }, (route) => changes.push(route));
  assert.equal(nav.current, 'explore');
  assert.equal(elements.get('#screen-home').hidden, true);
  assert.deepEqual(pushes, []);

  const click = new Event('click', { cancelable: true });
  elements.get('#nav-passport').dispatchEvent(click);
  assert.equal(click.defaultPrevented, true);
  assert.equal(elements.get('#nav-passport').attributes.get('aria-current'), 'page');
  assert.equal(elements.get('#screen-passport').focused, true);
  assert.deepEqual(pushes, ['#passport']);

  browser.location.hash = '#explore';
  browser.dispatchEvent(new Event('popstate'));
  assert.equal(nav.current, 'explore');
  assert.deepEqual(pushes, ['#passport']);
  assert.deepEqual(changes, ['explore', 'passport', 'explore']);
  assert.equal(routeFromHash('#unknown'), 'home');
});
