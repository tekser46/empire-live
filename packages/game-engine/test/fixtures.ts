/**
 * Gifts only bring gold now; the ruler buys the soldiers. The war tests are about marching and
 * fighting, so they put a gift-sized army straight into the field with `arm`.
 */
import { armyOf, type Army } from '@empire/shared';
import type { GameEngine } from '../src/index';

export const TROOPS: Record<string, Partial<Army>> = {
  Rose: { soldier: 25 },
  'Finger Heart': { soldier: 125 },
  Perfume: { archer: 500 },
  Corgi: { cavalry: 7_500 },
  'Money Gun': { musketeer: 12_500 },
  Galaxy: { guard: 25_000 },
  'Gerry the Giraffe': { guard: 25_000 },
  Motorcycle: { cannon: 500 },
  Lion: { heavy: 750_000 },
  Universe: { elite: 1_125_000 },
};

export function arm(engine: GameEngine, viewer: string, gift: string, count = 1): void {
  const player = engine.getPlayer(viewer);
  if (!player?.kingdom) return;
  const troops = Object.fromEntries(Object.entries(TROOPS[gift] ?? {}).map(([unit, men]) => [unit, men! * count]));
  engine['war'].recruit(player.kingdom, armyOf(troops), player.castle, true);
}
