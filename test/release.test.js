import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import test from 'node:test';
import { interfaceCopy } from '../public/js/ui-copy.js';

test('serves health and current public modules without exposing project files', async (t) => {
  const server = spawn(process.execPath, [fileURLToPath(new URL('../server.js', import.meta.url))], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  const base = await new Promise((resolve, reject) => {
    const deadline = setTimeout(() => reject(Error('Server did not start')), 5000);
    server.stdout.on('data', (chunk) => {
      const url = chunk.toString().match(/http:\/\/localhost:\d+/u)?.[0];
      if (url) {
        clearTimeout(deadline);
        resolve(url);
      }
    });
    server.once('exit', (code) => { clearTimeout(deadline); reject(Error('Server exited ' + code)); });
    server.once('error', (error) => { clearTimeout(deadline); reject(error); });
  });
  const health = await fetch(base + '/healthz');
  const release = await health.json();
  assert.equal(release.status, 'ok');
  assert.match(release.build, /^[0-9a-f]{12}$/u);
  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.match(page.headers.get('content-security-policy'), /default-src 'self'/u);
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  const markup = await page.text();
  assert.equal(page.headers.get('x-edumate-build'), release.build);
  assert.match(markup, new RegExp('id="release-build"[^>]*>' + release.build + '<', 'u'));
  assert.match(markup, /id="screen-passport"/u);
  assert.match(markup, /data-ui="homeLevel">[^<]*<\/span><\/p>/u);
  assert.doesNotMatch(markup, /\bstyle=/u);
  for (const [, key] of markup.matchAll(/data-ui="([^"]+)"/gu)) {
    for (const language of ['en', 'hi', 'hinglish']) {
      assert.equal(typeof interfaceCopy(language)[key], 'string', key + ' in ' + language);
    }
  }

  const visited = new Set();
  async function verify(path) {
    if (visited.has(path)) return;
    visited.add(path);
    const module = await fetch(base + path);
    assert.equal(module.status, 200, path);
    assert.match(module.headers.get('content-type'), /text\/javascript/u);
    for (const [, name] of (await module.text()).matchAll(/\bfrom ['"](\.\/[^'"]+\.js)['"]/gu)) {
      await verify(new URL(name, base + path).pathname);
    }
  }
  await verify('/js/app.js');
  assert.ok(visited.has('/js/check-panel.js'));
  assert.ok(visited.has('/js/model-answers.js'));
  for (const path of ['/server.js', '/.env', '/Dockerfile', '/package.json']) {
    assert.equal((await fetch(base + path)).status, 404, path);
  }
  assert.match((await fetch(base + '/styles.css')).headers.get('content-type'), /text\/css/u);
  assert.equal((await fetch(base + '/healthz', { method: 'POST' })).status, 405);
  assert.equal(await (await fetch(base + '/healthz', { method: 'HEAD' })).text(), '');

  const conflict = spawn(process.execPath, [fileURLToPath(new URL('../server.js', import.meta.url))], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: new URL(base).port },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  t.after(() => conflict.kill());
  let diagnostic = '';
  conflict.stderr.on('data', (chunk) => { diagnostic += chunk; });
  const [code] = await once(conflict, 'close');
  assert.equal(code, 1);
  assert.match(diagnostic, /already in use/u);
  assert.equal((await fetch(base + '/healthz')).status, 200);
});

test('rejects a malformed deployment port instead of binding an ephemeral port', async (t) => {
  const server = spawn(process.execPath, [fileURLToPath(new URL('../server.js', import.meta.url))], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: ' ' },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  t.after(() => server.kill());
  let diagnostic = '';
  server.stderr.on('data', (chunk) => { diagnostic += chunk; });
  const [code] = await once(server, 'close');
  assert.equal(code, 1);
  assert.match(diagnostic, /Set PORT to an integer/u);
});
