/** Sends one file of a built screen, never anything outside its folder. */
import { createReadStream, existsSync, statSync, type ReadStream } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { pipeline } from 'node:stream';

export const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
};

/** Streams a file out; a reader who goes away half way must not leave it open. */
export function sendFile(path: string, res: ServerResponse): ReadStream {
  const file = createReadStream(path);
  pipeline(file, res, () => {});
  return file;
}

export function serveFile(base: string, pathname: string, res: ServerResponse, headers: Record<string, string> = {}): ReadStream | undefined {
  let path: string;
  try {
    path = normalize(join(base, decodeURIComponent(pathname)));
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (path !== base && !path.startsWith(base + sep)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Bulunamadı. Arayüzleri derlemek için: pnpm build');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream', ...headers });
  return sendFile(path, res);
}
