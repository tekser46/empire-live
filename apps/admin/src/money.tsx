/** What the coins are worth: what viewers pay, what TikTok and the app stores keep, what is left to you. */
import { GIFTS, type AdminState, type MoneySettings } from '@empire/shared';
import { useEffect, useState } from 'react';
import type { Send } from './balance';

const lira = (value: number) => value.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: value < 100 ? 2 : 0 });
const number = (value: number) => value.toLocaleString('tr-TR');

/** the three figures of so many coins */
export function worth(coins: number, rates: MoneySettings) {
  const paid = coins * rates.coinTry;
  const yours = coins * rates.coinUsd * rates.usdTry;
  return { paid, yours, cut: paid - yours };
}

const FIELDS: { key: keyof MoneySettings; label: string; unit: string }[] = [
  { key: 'coinTry', label: 'İzleyici 1 jetona öder', unit: 'TL' },
  { key: 'coinUsd', label: '1 jetonluk hediyeden size gelir', unit: 'dolar' },
  { key: 'usdTry', label: 'Dolar kuru', unit: 'TL' },
];

export function MoneyPanel({ admin, send }: { admin: AdminState; send: Send }) {
  const { rates, coins } = admin.money;
  const [edit, setEdit] = useState<Record<keyof MoneySettings, string>>({ coinTry: '', coinUsd: '', usdTry: '' });
  const [asked, setAsked] = useState('1000');
  useEffect(() => setEdit({ coinTry: String(rates.coinTry), coinUsd: String(rates.coinUsd), usdTry: String(rates.usdTry) }), [rates.coinTry, rates.coinUsd, rates.usdTry]);
  const one = worth(1, rates);
  const share = one.paid > 0 ? Math.round((one.yours / one.paid) * 100) : 0;
  const rows = [
    { label: 'Bu yayın', coins: coins.broadcast },
    { label: 'Bu ay', coins: coins.month },
    { label: 'Toplam', coins: coins.total },
  ];
  const calculated = Math.max(0, Math.floor(Number(asked) || 0));
  return (
    <>
      <section>
        <h2>Kazanç (tahmini)</h2>
        <table className="money">
          <thead>
            <tr>
              <th />
              <th>Jeton</th>
              <th>İzleyiciler ödedi</th>
              <th>TikTok + mağaza</th>
              <th>Size kalan</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const sum = worth(row.coins, rates);
              return (
                <tr key={row.label}>
                  <th>{row.label}</th>
                  <td>{number(row.coins)}</td>
                  <td>{lira(sum.paid)}</td>
                  <td>{lira(sum.cut)}</td>
                  <td className="yours">{lira(sum.yours)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="note">
          Yalnız TikTok’tan gerçekten gelen hediyeler sayılır (Test sekmesindekiler sayılmaz), bu özellik eklendiği günden itibaren ve oyun bağlıyken gelenler.
          Vergi ve para çekme ücreti düşülmemiştir. <b>Kesin tutar TikTok uygulamasındaki bakiyenizdir.</b>
        </p>
      </section>

      <section>
        <h2>Hesapla</h2>
        <form onSubmit={(e) => e.preventDefault()}>
          <label>
            <input className="narrow" type="number" min={0} value={asked} onChange={(e) => setAsked(e.target.value)} />
            jeton
          </label>
        </form>
        <p>
          İzleyici <b>{lira(worth(calculated, rates).paid)}</b> öder · TikTok ve mağaza <b>{lira(worth(calculated, rates).cut)}</b> alır · size{' '}
          <b className="yours">{lira(worth(calculated, rates).yours)}</b> kalır (%{share}).
        </p>
        <table className="money">
          <thead>
            <tr>
              <th>Hediye</th>
              <th>Jeton</th>
              <th>İzleyici öder</th>
              <th>Size kalan</th>
            </tr>
          </thead>
          <tbody>
            {GIFTS.map((g) => (
              <tr key={g.gift}>
                <th>{g.gift}</th>
                <td>{number(g.coins)}</td>
                <td>{lira(worth(g.coins, rates).paid)}</td>
                <td className="yours">{lira(worth(g.coins, rates).yours)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Oranlar</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send('admin:money', Object.fromEntries(FIELDS.map((f) => [f.key, Number(edit[f.key].replace(',', '.'))])));
          }}
        >
          {FIELDS.map((f) => (
            <label key={f.key}>
              {f.label}
              <input className="narrow" inputMode="decimal" value={edit[f.key]} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />
              {f.unit}
            </label>
          ))}
          <button>Kaydet</button>
        </form>
        <p className="note">
          14 Aralık 2026 değerleri. Jeton: uygulama içinden yaklaşık 0,88 TL, tiktok.com/coin’den yaklaşık 0,67 TL. Size gelen: TikTok bu oranı açıklamaz;
          yayıncıların bildirdiği 1 jeton = 1 elmas = 0,005 dolar kullanıldı. Bazı kaynaklar bunun yarısını söylüyor: ilk gerçek yayından sonra TikTok
          bakiyenizle karşılaştırıp düzeltin. Kuru da güncel tutun.
        </p>
      </section>
    </>
  );
}
