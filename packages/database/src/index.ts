/**
 * Persistence boundary. The prototype keeps the whole game in one JSON file;
 * a Prisma/PostgreSQL store implementing the same interface replaces it in stage 6.
 */
import { mkdir, readFile, rename, writeFile, copyFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export interface GameStore<T> {
  load(): Promise<T | undefined>;
  save(state: T): Promise<void>;
}

export class JsonFileStore<T> implements GameStore<T> {
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly path: string) {}

  async load(): Promise<T | undefined> {
    try {
      return JSON.parse(await readFile(this.path, 'utf8')) as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      // keep the unreadable file for inspection instead of overwriting it
      await copyFile(this.path, `${this.path}.corrupt-${Date.now()}`);
      throw new Error(`Kayıt dosyası okunamadı: ${(error as Error).message}`);
    }
  }

  /** Writes are serialised and atomic (temp file + rename). */
  save(state: T): Promise<void> {
    const json = JSON.stringify(state);
    this.queue = this.queue
      .catch(() => {})
      .then(async () => {
        await mkdir(dirname(this.path), { recursive: true });
        await writeFile(`${this.path}.tmp`, json, 'utf8');
        await rename(`${this.path}.tmp`, this.path);
      });
    return this.queue;
  }
}
