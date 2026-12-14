import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, writeFileSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { ownHost } from '../src/admin-gate';
import { serveFile } from '../src/static';

test('without a password only this machine by its own name is answered', () => {
  for (const host of ['localhost:3001', '127.0.0.1:3001', '[::1]:3001', 'LOCALHOST', 'oyun.example.com:3001']) assert.ok(ownHost(host, ''), host);
  for (const host of ['evil.example', 'evil.example:3001', 'localhost.evil.example', 'example.com:3001', 'xoyun.example.com', 'oyun.example.com.evil.example', '192.168.1.5:3001', undefined]) assert.ok(!ownHost(host, ''), String(host));
  assert.ok(ownHost('192.168.1.5:3001', 'parola'), 'with a password the panel asks for it instead');
});

test('a reader who leaves half way does not leave the file open', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'empire-'));
  writeFileSync(join(dir, 'big.bin'), Buffer.alloc(4 * 1024 * 1024));
  const res = Object.assign(new PassThrough(), { writeHead: () => res });
  const file = serveFile(dir, '/big.bin', res as unknown as ServerResponse)!;
  await once(file, 'open');
  // the stream is told the reader left, then closes: only the closing matters here
  const closed = new Promise<void>((done) => file.once('close', () => done()));
  res.destroy();
  await Promise.race([closed, new Promise((_, fail) => setTimeout(() => fail(new Error('the file stayed open')), 2000))]);
});
