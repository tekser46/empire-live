/** The panel's password (ADMIN_PASSWORD). Without one the panel is open to whoever reaches this machine. */
import { createHash, timingSafeEqual } from 'node:crypto';
import type { AdminDenial } from '@empire/shared';

/**
 * A page elsewhere can point its own name at this machine and then talk to it as if it were its own.
 * Without a password, only requests that ask for this machine by its own name are answered.
 * `oyun.example.com` is the name TikTok LIVE Studio is given, since it takes only addresses that end like a
 * real one; the computer's hosts file points it here, and example.com is reserved, so nobody else can hold it.
 */
export function ownHost(host: string | undefined, password: string): boolean {
  return Boolean(password) || /^(localhost|127\.0\.0\.1|\[::1\]|oyun\.example\.com)(:\d+)?$/i.test(host ?? '');
}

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
