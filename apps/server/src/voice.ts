/** Turns the host's lines into sound files with the speech voices installed in Windows. */
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync, mkdirSync, unlink } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

export interface Spoken {
  url: string;
  /** how long it lasts, when the voice knows */
  seconds?: number;
}

/** how a line is to be said; only the paid voice can do more than read it */
export type VoiceStyle = 'shout';

export interface Voice {
  /** the spoken line, or undefined when there is no voice to say it */
  render(text: string, style?: VoiceStyle): Promise<Spoken | undefined>;
  file(name: string): string | undefined;
}

type Log = (level: 'info' | 'warn', message: string) => void;

const KEEP = 30;
export const silent: Voice = { render: async () => undefined, file: () => undefined };

export function createVoice(script: string, language: string, log: Log): Voice {
  if (process.platform !== 'win32') return silent;
  const dir = join(tmpdir(), 'empire-live-voice');
  mkdirSync(dir, { recursive: true });

  let child: ChildProcessWithoutNullStreams;
  try {
    child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-File', script, '-OutDir', dir, '-Language', language], { windowsHide: true });
  } catch (error) {
    log('warn', `Ses başlatılamadı: ${(error as Error).message}`);
    return silent;
  }

  let ready = false;
  let next = Date.now();
  const made: number[] = [];
  const waiting = new Map<number, (ok: boolean) => void>();
  createInterface({ input: child.stdout }).on('line', (line) => {
    const [word, id, ...rest] = line.trim().split(' ');
    if (word === 'ready') {
      ready = true;
      log('info', `Sesli anlatım açık: ${[id, ...rest].join(' ')}`);
    } else if (word === 'novoice') {
      log('warn', `Windows'ta "${language}" dilinde ses yüklü değil; anlatım yazıyla gösterilecek. Ayarlar → Zaman ve dil → Konuşma → Ses ekle.`);
    } else if (word === 'done' || word === 'fail') {
      if (word === 'fail') log('warn', `Ses üretilemedi: ${rest.join(' ')}`);
      waiting.get(Number(id))?.(word === 'done');
      waiting.delete(Number(id));
    }
  });
  child.stderr.on('data', (data) => log('warn', `Ses: ${String(data).trim().slice(0, 200)}`));
  child.on('error', (error) => log('warn', `Ses: ${error.message}`));
  child.on('exit', () => (ready = false));

  return {
    render(text) {
      if (!ready) return Promise.resolve(undefined);
      const id = next++;
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          waiting.delete(id);
          resolve(undefined);
        }, 8000);
        waiting.set(id, (ok) => {
          clearTimeout(timer);
          if (!ok) return resolve(undefined);
          made.push(id);
          if (made.length > KEEP) unlink(join(dir, `${made.shift()}.wav`), () => {});
          resolve({ url: `/tts/${id}.wav` });
        });
        child.stdin.write(`${id} ${Buffer.from(text, 'utf8').toString('base64')}\n`);
      });
    },
    file(name) {
      if (!/^\d+\.wav$/.test(name)) return undefined;
      const path = join(dir, name);
      return existsSync(path) ? path : undefined;
    },
  };
}
