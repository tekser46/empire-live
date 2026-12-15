/**
 * The panel's test tab sends events in the name of "a test viewer". A name that belongs to someone who is really in
 * the game is that person, not a made-up namesake: without this the same name made a second, different player.
 */
import { fold } from '@empire/game-engine';
import type { LiveUser } from '@empire/shared';

export interface Person {
  id: string;
  nickname: string;
  uniqueId: string;
  avatarUrl?: string;
}

/** letters and digits only, so "Fatma😊" and "fatma" are the same name */
const plain = (text: string): string => fold(text).replace(/[^\p{L}\p{N}]+/gu, '');

/**
 * The real viewer the typed name stands for, if there is one:
 * `@name` is a TikTok user name; anything else is a nickname, matched whole (case, accents and emoji aside).
 * Nobody real by that name: undefined, and the test viewer stays what it was. Two real people with the same
 * name: an error that lists them, so that nothing goes to the wrong one.
 */
export function realViewer(typed: string, people: Iterable<Person>): LiveUser | undefined {
  const name = typed.trim();
  if (!name) return undefined;
  const handle = name.startsWith('@');
  const wanted = plain(handle ? name.slice(1) : name);
  if (!wanted) return undefined;
  const found = [...people].filter((p) => !p.id.startsWith('sim:') && plain(handle ? p.uniqueId : p.nickname) === wanted);
  if (found.length === 0) return undefined;
  if (found.length > 1) {
    const list = found.slice(0, 5).map((p) => `${p.nickname} (@${p.uniqueId})`).join(', ');
    throw new Error(`Bu adda ${found.length} izleyici var: ${list}. @kullanıcıadı yazın`);
  }
  const [one] = found;
  return { userId: one.id, uniqueId: one.uniqueId, nickname: one.nickname, avatarUrl: one.avatarUrl };
}
