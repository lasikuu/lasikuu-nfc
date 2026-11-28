import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { PUBLIC_DIR } from './site.mjs';

const CHROMIUM_BINARY = process.env.TAP_CHROMIUM ?? '/usr/sbin/chromium';
const SCRATCH_DIR = '/tmp/opencode';
const LAUNCH_TIMEOUT_MS = 20000;
const COMMAND_TIMEOUT_MS = 15000;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.vcf': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function parseHeadersFile(text) {
  const rules = [];
  let current = null;
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    if (!/^\s/.test(line)) {
      current = { pattern: line.trim(), headers: {} };
      rules.push(current);
    } else if (current) {
      const colon = line.indexOf(':');
      current.headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
    }
  }
  return rules;
}

function headersFor(rules, pathname) {
  const headers = {};
  for (const rule of rules) {
    const matches = rule.pattern === '/*' || rule.pattern === pathname;
    if (matches) Object.assign(headers, rule.headers);
  }
  return headers;
}

export async function startStaticServer() {
  const headersPath = join(PUBLIC_DIR, '_headers');
  const rules = parseHeadersFile(await readFile(headersPath, 'utf8'));
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://127.0.0.1');
    const relative = pathname === '/' ? 'index.html' : normalize(pathname).replace(/^\/+/, '');
    const file = join(PUBLIC_DIR, relative);
    const extraHeaders = headersFor(rules, pathname);
    let status = 200;
    let body;
    let target = file;
    try {
      const info = await stat(target);
      if (!info.isFile() || !target.startsWith(PUBLIC_DIR)) throw new Error('not a file');
    } catch {
      status = 404;
      target = join(PUBLIC_DIR, '404.html');
    }
    try {
      body = await readFile(target);
    } catch {
      response.writeHead(404, { 'content-type': 'text/plain' }).end('missing');
      return;
    }
    response.writeHead(status, {
      'content-type': CONTENT_TYPES[extname(target)] ?? 'application/octet-stream',
      ...extraHeaders,
    });
    response.end(body);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  return {
    origin: `http://127.0.0.1:${port}`,
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = [];
    socket.addEventListener('message', (event) => this.#onMessage(JSON.parse(event.data)));
    socket.addEventListener('close', () => {
      for (const { reject } of this.pending.values()) reject(new Error('DevTools socket closed'));
      this.pending.clear();
    });
  }

  static async connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', () => reject(new Error(`Cannot connect to ${url}`)), { once: true });
    });
    return new Cdp(socket);
  }

  #onMessage(message) {
    if (message.id !== undefined) {
      const entry = this.pending.get(message.id);
      if (!entry) return;
      this.pending.delete(message.id);
      clearTimeout(entry.timer);
      if (message.error) entry.reject(new Error(`${entry.method}: ${message.error.message}`));
      else entry.resolve(message.result);
      return;
    }
    for (const listener of this.listeners) listener(message);
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId;
    this.nextId += 1;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method} timed out after ${COMMAND_TIMEOUT_MS} ms`));
      }, COMMAND_TIMEOUT_MS);
      this.pending.set(id, { resolve, reject, timer, method });
      this.socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  onEvent(listener) {
    this.listeners.push(listener);
  }

  close() {
    this.socket.close();
  }
}

export async function launchChromium() {
  await mkdir(SCRATCH_DIR, { recursive: true });
  const userDataDir = await mkdtemp(join(SCRATCH_DIR, 'tap-chromium-'));
  const child = spawn(
    CHROMIUM_BINARY,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-breakpad',
      '--disable-extensions',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const exited = new Promise((resolve) => child.once('exit', resolve));
  const killOnExit = () => child.kill('SIGKILL');
  process.once('exit', killOnExit);

  let stderr = '';
  const endpoint = new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Chromium did not report a DevTools endpoint within ${LAUNCH_TIMEOUT_MS} ms:\n${stderr}`)),
      LAUNCH_TIMEOUT_MS,
    );
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(stderr);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chromium exited with code ${code} before reporting an endpoint:\n${stderr}`));
    });
  });

  let cdp;
  const close = async () => {
    cdp?.close();
    child.kill('SIGTERM');
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
    await exited;
    clearTimeout(timer);
    process.removeListener('exit', killOnExit);
    await rm(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  };

  try {
    cdp = await Cdp.connect(await endpoint);
  } catch (error) {
    await close();
    throw error;
  }
  return { cdp, close };
}

export async function openPage(browser, url, { width, height = 844, reducedMotion = false }) {
  const { cdp } = browser;
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => cdp.send(method, params, sessionId);

  const requests = [];
  const failures = [];
  const issues = [];
  const consoleErrors = [];
  let resolveLoaded;
  const loaded = new Promise((resolve) => {
    resolveLoaded = resolve;
  });
  cdp.onEvent((message) => {
    if (message.sessionId !== sessionId) return;
    const { method, params } = message;
    if (method === 'Network.requestWillBeSent') requests.push(params.request.url);
    else if (method === 'Network.loadingFailed') {
      failures.push({ requestId: params.requestId, error: params.errorText, blocked: params.blockedReason });
    } else if (method === 'Audits.issueAdded') issues.push(params.issue);
    else if (method === 'Log.entryAdded' && params.entry.level === 'error') {
      consoleErrors.push({ text: params.entry.text, url: params.entry.url ?? null });
    } else if (method === 'Runtime.exceptionThrown') {
      consoleErrors.push({ text: params.exceptionDetails.text, url: null });
    }
    else if (method === 'Page.loadEventFired') resolveLoaded();
  });

  for (const domain of ['Page', 'Network', 'Audits', 'Log', 'Runtime']) await send(`${domain}.enable`);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (reducedMotion) {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  }
  await send('Page.navigate', { url });
  let loadTimer;
  const loadTimeout = new Promise((_, reject) => {
    loadTimer = setTimeout(
      () => reject(new Error(`${url} did not finish loading within ${COMMAND_TIMEOUT_MS} ms`)),
      COMMAND_TIMEOUT_MS,
    );
  });
  try {
    await Promise.race([loaded, loadTimeout]);
  } finally {
    clearTimeout(loadTimer);
  }

  return {
    requests,
    failures,
    issues,
    consoleErrors,
    async evaluate(fn, argument) {
      const expression = `(${fn.toString()})(${JSON.stringify(argument ?? null)})`;
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (exceptionDetails) {
        throw new Error(`In-page evaluation failed: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
      }
      return result.value;
    },
    async close() {
      await cdp.send('Target.closeTarget', { targetId });
    },
  };
}
