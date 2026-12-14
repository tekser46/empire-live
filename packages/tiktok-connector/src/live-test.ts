/** Real-connection smoke test:  pnpm tiktok:test <username> [seconds] */
import { TikTokLiveAdapter } from './tiktok-live';

const [username, seconds = '60'] = process.argv.slice(2);
if (!username) {
  console.error('Kullanım: pnpm tiktok:test <tiktok_kullanici_adi> [saniye]');
  process.exit(1);
}

const counts: Record<string, number> = {};
const adapter = new TikTokLiveAdapter(
  {
    onEvent: (e) => {
      counts[e.type] = (counts[e.type] ?? 0) + 1;
      const detail =
        e.type === 'comment' ? e.text : e.type === 'gift' ? `${e.giftName} x${e.count}` : e.type === 'like' ? `+${e.count}` : '';
      console.log(`${e.type.padEnd(7)} @${e.user.uniqueId} ${detail}`);
    },
    onStatus: (s) => console.log(`[durum] ${s.state}${s.message ? ` (${s.message})` : ''}`),
    onError: (message) => console.log(`[hata] ${message}`),
  },
  { apiKey: process.env.EULER_API_KEY || undefined },
);

await adapter.connect(username);
setTimeout(async () => {
  await adapter.disconnect();
  console.log('Olay sayıları:', counts);
  process.exit(0);
}, Number(seconds) * 1000);
