/** Who rules each state: decided only by how much a viewer has gifted it. */
import type { KingdomId, Rank } from '@empire/shared';
import type { CourtSeat, Player } from './state';

/** Seats in order of coins: the ruler, two viziers, the commander in chief, five garrison commanders. */
export const COURT: Rank[] = ['king', 'vizier', 'vizier', 'serasker', 'commander', 'commander', 'commander', 'commander', 'commander'];

/**
 * Ranks a kingdom's gift senders. On equal coins whoever reached that total first stays ahead,
 * so a throne is only taken by giving strictly more than its holder.
 */
export function seatCourt(players: Iterable<Player>, id: KingdomId, previous: CourtSeat[], now: number): CourtSeat[] {
  const givers: Player[] = [];
  for (const p of players) if (p.kingdom === id && p.coins > 0) givers.push(p);
  givers.sort((a, b) => b.coins - a.coins || a.coinsAt - b.coinsAt || a.firstSeen - b.firstSeen);
  return givers.slice(0, COURT.length).map((p, i) => {
    const rank = COURT[i];
    const held = previous.find((s) => s.id === p.id && s.rank === rank);
    return { id: p.id, rank, since: held?.since ?? now };
  });
}
