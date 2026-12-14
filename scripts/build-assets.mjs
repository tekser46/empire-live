// Rebuild the 3D assets:  pnpm assets [kingdoms|props|terrain|<kingdom id> ...]
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function findBlender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const base = 'C:\\Program Files\\Blender Foundation';
  if (existsSync(base)) {
    for (const dir of readdirSync(base).sort().reverse()) {
      const exe = join(base, dir, 'blender.exe');
      if (existsSync(exe)) return exe;
    }
  }
  return 'blender';
}

const run = spawnSync(
  findBlender(),
  ['-b', '--factory-startup', '--python-exit-code', '1', '--python', 'blender/scripts/build_all.py', '--', ...process.argv.slice(2)],
  { stdio: 'inherit' },
);
if (run.error) console.error('Blender bulunamadı. BLENDER ortam değişkenine blender.exe yolunu yazın.');
process.exit(run.status ?? 1);
