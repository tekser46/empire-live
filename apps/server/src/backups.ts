/** Copies of the game kept beside the save: one every hour, and those the panel asks for. */
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { JsonFileStore } from '@empire/database';
import type { EngineState } from '@empire/game-engine';
import { isCastle, type BackupInfo } from '@empire/shared';

const NAME = /^(backup|auto)-(\d+)\.json$/;
/** hourly copies kept; the ones asked for are never removed */
const AUTO_KEPT = 24;

export function createBackups(dir: string, now: () => number = Date.now) {
  const taken = (name: string) => Number(NAME.exec(name)![2]);
  const names = async () => (await readdir(dir).catch(() => [] as string[])).filter((name) => NAME.test(name)).sort((a, b) => taken(b) - taken(a));

  /** Only a name from the folder's own list is ever opened. */
  async function load(name: string): Promise<EngineState> {
    if (!(await names()).includes(name)) throw new Error('Böyle bir yedek yok');
    const state = await new JsonFileStore<EngineState>(join(dir, name)).load();
    if (!state?.kingdoms || !state.players) throw new Error('Yedek okunamadı');
    return state;
  }

  return {
    load,
    async save(state: EngineState, kind: 'backup' | 'auto' = 'backup'): Promise<string> {
      const name = `${kind}-${now()}.json`;
      await new JsonFileStore<EngineState>(join(dir, name)).save(state);
      if (kind === 'auto') {
        const old = (await names()).filter((n) => n.startsWith('auto-')).slice(AUTO_KEPT);
        for (const file of old) await rm(join(dir, file), { force: true });
      }
      return name;
    },
    async list(): Promise<BackupInfo[]> {
      const found: BackupInfo[] = [];
      for (const name of await names()) {
        const state = await load(name).catch(() => undefined);
        if (!state) continue;
        found.push({
          name,
          savedAt: state.savedAt ?? taken(name),
          month: state.season?.month ?? '',
          players: state.players.length,
          castles: (state.castles ?? []).filter((c) => isCastle(c.garrisons)).length,
        });
      }
      return found;
    },
  };
}
