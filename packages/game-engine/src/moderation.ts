/**
 * Only recognised commands ever reach the screen, so chat text is never echoed.
 * What viewers can put on screen is their display name; that is what we filter here.
 */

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
