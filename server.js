import { createHash } from 'node:crypto';
import { readFile, readdir, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDirectory = await realpath(fileURLToPath(new URL('./public/', import.meta.url)));
const modules = await readdir(join(publicDirectory, 'js'), { withFileTypes: true });
const assetPaths = ['index.html', 'styles.css', ...modules
  .filter((entry) => entry.isFile() && /^[a-z0-9]+(?:-[a-z0-9]+)*\.js$/.test(entry.name))
  .map((entry) => 'js/' + entry.name).sort()];
const digest = createHash('sha256').update(await readFile(new URL(import.meta.url)));
const assets = new Map();
for (const path of assetPaths) {
  const expected = join(publicDirectory, path);
  if (await realpath(expected) !== expected) throw new Error('Public asset resolves outside its expected path: ' + path);
  const body = await readFile(expected);
  const type = path.startsWith('js/') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html';
  digest.update(path).update('\0').update(body);
  assets.set('/' + path, { type: type + '; charset=utf-8', body });
}
const build = digest.digest('hex').slice(0, 12);
const page = assets.get('/index.html');
page.body = Buffer.from(page.body.toString('utf8').replaceAll('__EDUMATE_BUILD__', build));
assets.set('/', page);
const contentPolicy = "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
const plainText = 'text/plain; charset=utf-8';

function send(response, status, type, body, headOnly) {
  response.writeHead(status, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': contentPolicy,
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'microphone=(self)',
    'X-EduMate-Build': build,
  });
  response.end(headOnly ? undefined : body);
}

const server = createServer({ headersTimeout: 10000, requestTimeout: 15000 }, (request, response) => {
  const headOnly = request.method === 'HEAD';
  if (request.method !== 'GET' && !headOnly) {
    response.setHeader('Allow', 'GET, HEAD');
    send(response, 405, plainText, 'Method not allowed', false);
    return;
  }

  const [pathname] = request.url.split('?');
  if (pathname === '/healthz') {
    send(response, 200, 'application/json; charset=utf-8', JSON.stringify({ status: 'ok', build }), headOnly);
    return;
  }

  const target = assets.get(pathname);
  if (target) {
    send(response, 200, target.type, target.body, headOnly);
    return;
  }

  send(response, 404, plainText, 'Not found', headOnly);
});

const host = process.env.HOST || '127.0.0.1';
const portSetting = process.env.PORT ?? '8080';
const port = Number(portSetting);
if (!/^\d{1,5}$/u.test(portSetting) || port > 65535) {
  console.error('Set PORT to an integer between 0 and 65535.');
  process.exit(1);
}
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE'
    ? `Port ${port} is already in use. Set PORT to a free port and try again.`
    : `Unable to start EduMate Voice on ${host}:${port} (${error.code || error.message}).`);
  process.exitCode = 1;
});
let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  const deadline = setTimeout(() => server.closeAllConnections(), 5000);
  deadline.unref();
  server.close((error) => {
    clearTimeout(deadline);
    if (error && error.code !== 'ERR_SERVER_NOT_RUNNING') process.exitCode = 1;
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
server.listen(port, host, () => {
  console.log(`EduMate Voice is running at http://localhost:${server.address().port} (build ${build})`);
});
