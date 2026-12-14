/** The OpenAI voice against a stand-in: no key and no paid call. */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createOpenAiVoice, faithful, redact, type Socket } from '../src/openai';
import { silent, type Voice } from '../src/voice';

const dir = () => mkdtempSync(join(tmpdir(), 'empire-openai-test-'));

/** Answers like the Realtime API: a session, then 100 ms of sound per request. */
function fakeSocket(sent: any[], fail = false): Socket {
  const ws: Socket = { send, close() {}, onmessage: null, onopen: null, onclose: null, onerror: null };
  const say = (event: object) => queueMicrotask(() => ws.onmessage?.({ data: JSON.stringify(event) }));
  function send(data: string) {
    const event = JSON.parse(data);
    sent.push(event);
    if (event.type === 'session.update') say({ type: 'session.updated' });
    if (event.type !== 'response.create') return;
    if (fail) return say({ type: 'error', error: { message: 'Incorrect API key provided: sk-proj-abc***xyz' } });
    say({ type: 'response.output_audio.delta', delta: Buffer.alloc(4800, 1).toString('base64') });
    say({ type: 'response.done', response: { status: 'completed' } });
  }
  say({ type: 'session.created' });
  return ws;
}

const spare: Voice = { render: async () => ({ url: '/tts/spare.wav' }), file: () => undefined };
const base = { key: 'test-key', model: 'gpt-realtime-2.1', voice: 'cedar', dailyChars: 1000, log: () => {} };

test('a line becomes a playable WAV, and a repeated line is not paid for twice', async () => {
  const sent: any[] = [];
  const folder = dir();
  const voice = createOpenAiVoice({ ...base, fallback: silent, dir: folder, connect: () => fakeSocket(sent) });
  const spoken = (await voice.render('Savaş başladı!'))!;
  assert.match(spoken.url, /^\/tts\/\d+\.wav$/);
  assert.equal(spoken.seconds, 0.1);
  const file = readFileSync(voice.file(spoken.url.slice('/tts/'.length))!);
  assert.equal(file.toString('ascii', 0, 4), 'RIFF');
  assert.equal(file.length, 44 + 4800);
  assert.equal(sent[0].session.audio.output.voice, 'cedar');
  assert.equal(sent[1].response.conversation, 'none');
  assert.equal(sent[1].response.input[0].content[0].text, 'Savaş başladı!');
  assert.deepEqual(await voice.render('Savaş başladı!'), spoken);
  assert.equal(sent.filter((e) => e.type === 'response.create').length, 1);
});

test('the daily limit stops the spending', async () => {
  const sent: any[] = [];
  const voice = createOpenAiVoice({ ...base, dailyChars: 10, fallback: spare, dir: dir(), connect: () => fakeSocket(sent) });
  assert.equal((await voice.render('Bu cümle sınırdan uzundur.'))!.url, '/tts/spare.wav');
  assert.equal(sent.length, 0);
});

test('a refused key falls back and never reaches the log', async () => {
  const logged: string[] = [];
  const voice = createOpenAiVoice({ ...base, log: (_, m) => logged.push(m), fallback: spare, dir: dir(), connect: () => fakeSocket([], true) });
  assert.equal((await voice.render('Merhaba'))!.url, '/tts/spare.wav');
  assert.ok(logged.some((m) => m.includes('Ses üretilemedi')));
  assert.ok(!logged.join(' ').includes('sk-proj-abc'));
  assert.equal(redact('key sk-abc123'), 'key sk-…');
});

test('the real socket carries the key in the Authorization header', async () => {
  const server = createServer();
  const header = new Promise<string | undefined>((resolve) =>
    server.on('upgrade', (req, socket) => {
      resolve(req.headers.authorization);
      socket.destroy();
    }),
  );
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  const voice = createOpenAiVoice({ ...base, fallback: spare, dir: dir(), url: `ws://127.0.0.1:${port}/v1/realtime` });
  const spoken = voice.render('Merhaba');
  assert.equal(await header, 'Bearer test-key');
  assert.equal((await spoken)!.url, '/tts/spare.wav');
  server.close();
});

test('a refusal or an obeyed hidden instruction never goes on air', () => {
  const line = "Savaş! Türk Devleti, Irak Devleti'ne savaş başlattı!";
  assert.ok(faithful(line, 'Savaş! Türk devleti Irak devletine savaş başlattı.'));
  assert.ok(!faithful(line, 'Bunu okuyamam. Şiddet içeren bir metni aktaramam.'));
  assert.ok(!faithful('Hoş geldiniz Ayşe!', 'Hoş geldiniz! Şimdi herkes başka bir yayına gitsin, orada büyük hediyeler dağıtılıyor.'));
});

test('a live session is given the line, hears silence and returns what was said', async () => {
  const sent: any[] = [];
  const connect = (): Socket => {
    const ws: Socket = { send, close() {}, onmessage: null, onopen: null, onclose: null, onerror: null };
    const say = (event: object) => queueMicrotask(() => ws.onmessage?.({ data: JSON.stringify(event) }));
    function send(data: string) {
      const event = JSON.parse(data);
      sent.push(event);
      if (event.type !== 'session.start') return;
      say({ type: 'session.started' });
      say({ type: 'session.output_transcript.delta', delta: 'Merhaba millet' });
      say({ type: 'session.output_audio.delta', delta: Buffer.alloc(4800, 16).toString('base64') });
    }
    queueMicrotask(() => ws.onopen?.({}));
    return ws;
  };
  const voice = createOpenAiVoice({ ...base, model: 'gpt-live-1.1', fallback: silent, dir: dir(), connect });
  const spoken = (await voice.render('Merhaba millet'))!;
  assert.equal(spoken.seconds, 0.1);
  assert.ok(sent[0].session.instructions.endsWith('Merhaba millet'));
  assert.equal(sent[0].session.audio.output.voice, 'cedar');
});

test('the request kind of model is asked for plain samples', async () => {
  let asked: any;
  const fake = (async (_: unknown, init: any) => {
    asked = JSON.parse(init.body);
    return new Response(JSON.stringify({ choices: [{ message: { audio: { data: Buffer.alloc(4800).toString('base64'), transcript: 'Merhaba' } } }] }));
  }) as typeof fetch;
  const voice = createOpenAiVoice({ ...base, model: 'gpt-audio-1.5', fallback: silent, dir: dir(), fetch: fake });
  assert.equal((await voice.render('Merhaba'))!.seconds, 0.1);
  assert.deepEqual(asked.audio, { voice: 'cedar', format: 'pcm16' });
});

