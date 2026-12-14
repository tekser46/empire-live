/** Rewrites a line so a Turkish voice reads it properly. The words on screen are left as they are. */

const ONES = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];

function belowThousand(n: number): string {
  const h = Math.floor(n / 100);
  return [h > 1 ? ONES[h] : '', h ? 'yüz' : '', TENS[Math.floor(n / 10) % 10], ONES[n % 10]].filter(Boolean).join(' ');
}

export function turkishNumber(value: number): string {
  if (value === 0) return 'sıfır';
  const parts: string[] = [];
  let rest = value;
  for (const [size, word] of [[1e9, 'milyar'], [1e6, 'milyon'], [1e3, 'bin']] as const) {
    const count = Math.floor(rest / size);
    if (!count) continue;
    parts.push(word === 'bin' && count === 1 ? 'bin' : `${belowThousand(count)} ${word}`);
    rest %= size;
  }
  if (rest) parts.push(belowThousand(rest));
  return parts.join(' ');
}

export function speakable(text: string): string {
  return (
    text
      // emojis and ornaments are not words
      .replace(/[^\p{L}\p{N}\p{P}\s]/gu, ' ')
      .replace(/[·—–]/g, ', ')
      .replace(/’/g, "'")
      // "!savaş" is the command "savaş"
      .replace(/(^|\s)!(?=\p{L})/gu, '$1')
      // shouted words would be spelled out letter by letter
      .replace(/\p{Lu}{2,}/gu, (word) => word[0] + word.slice(1).toLocaleLowerCase('tr-TR'))
      // "12.000" is "on iki bin", not "twelve point zero"
      .replace(/\d{1,3}(?:\.\d{3})+|\d+/g, (digits) => {
        const value = Number(digits.replace(/\./g, ''));
        return value < 1e12 ? turkishNumber(value) : digits;
      })
      .replace(/\s+/g, ' ')
      .trim()
  );
}
