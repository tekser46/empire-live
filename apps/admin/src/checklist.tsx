/** Before going live: what TikTok asks of a stream like this one, and what the panel can see for itself. */
import { SCREEN_DEFAULTS, type AdminState, type ScreenSettings } from '@empire/shared';
import { useState } from 'react';

const ITEMS: [string, string][] = [
  ['camera', 'Kameram açık, yüzüm görünüyor. Yayın boyunca başında duracağım.'],
  ['talk', 'Yorumları okuyup izleyicilerle konuşacağım. Uzun süre ayrılacaksam yayını duraklatacağım.'],
  ['gifts', 'Tekrar tekrar hediye, takip ya da beğeni istemeyeceğim; hediye karşılığı söz vermeyeceğim.'],
  ['politics', 'Gerçek olaylara ve siyasete girmeyeceğim, halkları birbirine karşı kışkırtmayacağım: bu bir oyun.'],
  ['links', 'Ekranda QR kod, site adresi ya da başka platform göstermeyeceğim.'],
  ['age', '18 yaşından büyüğüm; çocukları yayının merkezine almayacağım.'],
  ['filter', 'TikTok’ta yorum filtresini açtım, mümkünse güvendiğim birini moderatör yaptım.'],
  ['ai', 'Yapay zekâ sesi açıksa bunu yayında da söyleyeceğim (ekranda etiketi kendiliğinden çıkar).'],
];

const SOURCES: [string, string][] = [
  ['LIVE para kazanma kuralları', 'https://www.tiktok.com/live/creators/en-US/rules_and_guidance/live_monetization_guidelines'],
  ['LIVE yayıncı kuralları', 'https://www.tiktok.com/live/studio/help/article/Before-you-go-LIVE/Community-Guidelines'],
  ['Hesap ve yaş sınırları', 'https://www.tiktok.com/community-guidelines/en/accounts-features'],
];

/** the ticks are for today's stream only */
const KEY = `yayin-kontrol-${new Date().toISOString().slice(0, 10)}`;
const ticked = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
};

export function Checklist({ admin }: { admin: AdminState }) {
  const [done, setDone] = useState(ticked);
  const screen: ScreenSettings = { ...SCREEN_DEFAULTS, ...admin.screen };
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    localStorage.setItem(KEY, JSON.stringify(next));
    setDone(next);
  };
  const warnings = [
    screen.calls === 'normal' && 'Beğeni ve hediye çağrıları “Sık”: TikTok bunu hediye yemi sayabilir.',
    !screen.safe && 'TikTok yerleşimi kapalı: yazılar TikTok’un düğmelerinin altında kalabilir.',
    screen.camera === 'off' && 'Oyun ekranında kamera alanı yok: kameranızı OBS ya da LIVE Studio’da mutlaka ekleyin.',
    admin.connection.state !== 'connected' && 'TikTok’a henüz bağlı değil.',
  ].filter(Boolean);
  return (
    <section>
      <h2>
        Yayın öncesi kontrol (TikTok kuralları) <small>{done.length} / {ITEMS.length}</small>
      </h2>
      {warnings.map((w) => (
        <p key={w as string} className="warning">
          ⚠ {w}
        </p>
      ))}
      <ul className="checks">
        {ITEMS.map(([id, text]) => (
          <li key={id}>
            <label>
              <input type="checkbox" checked={done.includes(id)} onChange={() => toggle(id)} /> {text}
            </label>
          </li>
        ))}
      </ul>
      <p className="note">
        TikTok bağlantısı resmi olmayan bir kütüphaneyle yapılır; TikTok şartları otomatik erişimi yasaklar, hesabınız kısıtlanabilir. Kurallar:{' '}
        {SOURCES.map(([name, url]) => (
          <a key={url} className="site" href={url} target="_blank" rel="noreferrer">
            {name} ↗{' '}
          </a>
        ))}
        (14 Aralık 2026’da bakıldı)
      </p>
    </section>
  );
}
