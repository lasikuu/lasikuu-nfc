import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = resolve(process.env.TAP_ROOT_DIR ?? join(here, '..', '..'));
export const PUBLIC_DIR = resolve(process.env.TAP_PUBLIC_DIR ?? join(ROOT_DIR, 'public'));

export function publicPath(name) {
  return join(PUBLIC_DIR, name);
}

export function readPublic(name) {
  return readFileSync(publicPath(name));
}

export function readRootText(name) {
  return readFileSync(join(ROOT_DIR, name), 'utf8');
}

export function gzipSize(buffer) {
  return gzipSync(buffer, { level: 9 }).length;
}

export function decodeUtf8Strict(buffer) {
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer);
}

export function listPublic() {
  return readdirSync(PUBLIC_DIR)
    .map((name) => ({ name, isFile: statSync(join(PUBLIC_DIR, name)).isFile() }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}

export function walkFiles(dir, skip = new Set(['.git', 'node_modules'])) {
  const found = [];
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) found.push(...walkFiles(full, skip));
    else if (stat.isFile()) found.push(full);
  }
  return found;
}
