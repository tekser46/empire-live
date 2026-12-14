/** The panel's password (ADMIN_PASSWORD). Without one the panel is open to whoever reaches this machine. */
import { createHash, timingSafeEqual } from 'node:crypto';
import type { AdminDenial } from '@empire/shared';

const TRIES = 5;
const LOCK_MS = 60_000;

export function createAdminGate(password: string, now: () => number = Date.now) {
  const digest = (text: string) => createHash('sha256').update(text).digest();
  let failures = 0;
  let lockedUntil = 0;
  return {
    /** undefined lets the panel in */
    check(given: unknown): AdminDenial | undefined {
      if (!password) return undefined;
      if (now() < lockedUntil) return 'locked';
      if (typeof given !== 'string' || !given) return 'ask';
      if (timingSafeEqual(digest(given), digest(password))) {
        failures = 0;
        return undefined;
      }
      if (++failures < TRIES) return 'wrong';
      failures = 0;
      lockedUntil = now() + LOCK_MS;
      return 'locked';
    },
  };
}
