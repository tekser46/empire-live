/**
 * Only recognised commands ever reach the screen, so chat text is never echoed.
 * What viewers can put on screen is their display name; that is what we filter here.
 */

import type { FlagKind } from '@empire/shared';

const FOLD: Record<string, string> = {
  'ı': 'i', 'İ': 'i', 'ş': 's', 'Ş': 's', 'ç': 'c', 'Ç': 'c',
  'ğ': 'g', 'Ğ': 'g', 'ü': 'u', 'Ü': 'u', 'ö': 'o', 'Ö': 'o', â: 'a', Â: 'a', î: 'i', Î: 'i', û: 'u', Û: 'u' };

/** Lower-case and strip Turkish diacritics so "!Mısır" and "!misir" match. */
export function fold(text: string): string {
  return text.replace(/[ıİşŞçÇğĞüÜöÖâÂîÎûÛ]/g, (c) => FOLD[c] ?? c).toLowerCase();
}

// Starter list (Turkish / English). Extend through the moderation panel later.
const BLOCKED = [
  'amk', 'aq', 'orospu', 'pic', 'siktir', 'sikerim', 'yarrak', 'gavat', 'ibne', 'kahpe',
  'fuck', 'shit', 'bitch', 'nigger', 'faggot', 'retard', 'nazi', 'hitler', 'isis', 'daes',
];

const URL_LIKE = /(https?:|www\.|\.com\b|\.net\b|t\.me\/)/i;

/*
 * What is looked for in comments, to be shown to the operator. Nobody is put out by these lists, so they
 * may be wider than the one that hides names; still, ordinary Turkish must pass ("sık sık", "amin").
 * Words are compared without Turkish diacritics: those of five letters or more also with their endings.
 */
const INSULTS = [
  'amk', 'amq', 'aq', 'mk', 'amcik', 'aminakoy', 'orospu', 'orosbu', 'orspu', 'pic', 'picler', 'siktir', 'sikerim', 'sikeyim', 'sikik',
  'yarrak', 'yarak', 'dalyarak', 'gavat', 'ibne', 'ibneler', 'kahpe', 'pezevenk', 'pust', 'gotveren', 'serefsiz', 'haysiyetsiz', 'namussuz',
  'gerizekali', 'salak', 'aptal', 'ahmak', 'fuck', 'fucker', 'fucking', 'shit', 'bitch', 'asshole', 'nigger', 'faggot', 'retard',
];
const POLITICS = ['pkk', 'ypg', 'feto', 'isid', 'isis', 'daes', 'nazi', 'hitler', 'teror', 'terorist', 'kahrolsun', 'gebersin', 'geberin', 'soykirim', 'bolucu'];
/** only as written with their own letters: without them they are everyday words */
const AS_WRITTEN = new Set(['göt', 'götü', 'götün', 'götüne', 'piç', 'taşak', 'amın', 'amına', 'amınakoyim', 'sikim', 'siktim']);
const ADVERT = /(https?:\/\/|www\.|\b[\w-]+\.(com|net|org|io|gg|me|ly|xyz)\b|t\.me\/|instagram|whatsapp|telegram|discord)/i;

/** The words of a text, letters spelled out one by one ("s i k") put back together. */
function wordsOf(text: string): string[] {
  const words: string[] = [];
  let spelled = '';
  for (const part of [...text.split(/[^\p{L}\p{N}]+/u), '']) {
    if (part.length === 1) {
      spelled += part;
      continue;
    }
    if (spelled) words.push(spelled);
    spelled = '';
    if (part) words.push(part);
  }
  return words;
}

const holds = (words: string[], list: readonly string[]) => words.some((w) => list.some((bad) => w === bad || (bad.length >= 5 && w.startsWith(bad))));

/** What is wrong with a comment, if anything. `own`: the operator's words. */
export function foulness(text: string, own: readonly string[] = []): FlagKind | undefined {
  // "siiiktir" reads the same as "siktir"
  const once = text.replace(/(\p{L})\1{2,}/gu, '$1');
  const words = wordsOf(fold(once));
  const mine = own.map((w) => fold(w).replace(/[^a-z0-9]+/g, '')).filter(Boolean);
  if (words.some((w) => mine.some((bad) => w === bad || (bad.length >= 4 && w.startsWith(bad))))) return 'own';
  if (holds(words, INSULTS) || wordsOf(once.toLocaleLowerCase('tr-TR')).some((w) => AS_WRITTEN.has(w))) return 'insult';
  if (holds(words, POLITICS)) return 'politics';
  if (ADVERT.test(fold(text))) return 'link';
  return undefined;
}

/** Short words must stand alone; longer ones are found inside others too. `extra`: the operator's own. */
export function isOffensive(text: string, extra: readonly string[] = []): boolean {
  const folded = fold(text);
  const words = folded.split(/[^a-z0-9]+/).filter(Boolean);
  const squashed = words.join('');
  return [...BLOCKED, ...extra.map((word) => fold(word).replace(/[^a-z0-9]+/g, ''))]
    .filter(Boolean)
    .some((bad) => (bad.length <= 4 ? words.includes(bad) : squashed.includes(bad)));
}

/** What the operator may not put on the broadcast: addresses, QR codes, other platforms (TikTok forbids them). */
const ELSEWHERE = /(\.(org|io|gg|me|ly|app|xyz|tr)\b|@\w|\bqr\b|instagram|whatsapp|telegram|discord|youtube|twitch|kick\b)/i;
export const leadsAway = (text: string): boolean => URL_LIKE.test(text) || ELSEWHERE.test(fold(text));

/**
 * What someone trying to break into a screen types: page, script, template or database code. Kept
 * narrow on purpose, as a ban is heavy: "<3", "->", "=)" or "<<<" are ordinary chat.
 */
const CODE: RegExp[] = [
  /<\s*\/?\s*(script|img|iframe|svg|object|embed|style|link|meta|video|audio|body|form|input|marquee|details|base)\b/i,
  /<[a-z][^<>]*[\s/](on[a-z]+|href|src)\s*=/i,
  /javascript\s*:/i,
  /\bon(error|load|click|mouseover|focus)\s*=/i,
  /\b(alert|eval)\s*\(/i,
  /\b(document\s*\.\s*(cookie|write|location)|window\s*\.\s*location|localStorage\b|innerHTML\b)/i,
  /\$\{[^}]*\}|\{\{[^}]*\}\}/,
  /\bunion\s+(all\s+)?select\b|\bdrop\s+table\b|'\s*or\s*'?1'?\s*=\s*'?1/i,
];

export const isCode = (text: string): boolean => CODE.some((rule) => rule.test(text));

export const HIDDEN_NAME = 'Gizli Yurttaş';

export function safeName(nickname: string, extra: readonly string[] = []): string {
  const clean = nickname.replace(/[\u0000-\u001f\u007f​-‏‪-‮]/g, '').trim().slice(0, 24);
  if (!clean || isOffensive(clean, extra) || URL_LIKE.test(clean)) return HIDDEN_NAME;
  return clean;
}

/** Sliding-window spam guard. */
export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(private readonly max: number, private readonly windowMs: number) {}

  allow(key: string, now: number): boolean {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 5000) this.hits.delete(this.hits.keys().next().value!);
    return true;
  }
}
