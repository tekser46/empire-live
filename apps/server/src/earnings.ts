/**
 * Coins that really came from TikTok, kept apart from the panel's trial gifts so that the money
 * shown is never made of pretend ones. Only what arrives while the game is connected is counted.
 */
import type { CoinTally } from '@empire/shared';

export interface EarningsData {
  broadcast: number;
  /** by calendar month, "2026-12" */
  months: Record<string, number>;
}

const monthOf = (at: number) => {
  const date = new Date(at);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

export function createEarnings(saved: EarningsData | undefined, now: () => number = Date.now) {
  let broadcast = saved?.broadcast ?? 0;
  const months: Record<string, number> = { ...saved?.months };
  return {
    add(coins: number): void {
      if (!Number.isFinite(coins) || coins <= 0) return;
      const month = monthOf(now());
      broadcast += Math.floor(coins);
      months[month] = (months[month] ?? 0) + Math.floor(coins);
    },
    /** a new broadcast starts counting from nothing; the month goes on */
    restart(): void {
      broadcast = 0;
    },
    coins: (): CoinTally => ({
      broadcast,
      month: months[monthOf(now())] ?? 0,
      total: Object.values(months).reduce((sum, n) => sum + n, 0),
    }),
    data: (): EarningsData => ({ broadcast, months }),
  };
}
