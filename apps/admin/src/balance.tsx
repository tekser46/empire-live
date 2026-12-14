/** The panel's balance tables: what each soldier costs, how hard it strikes, and whom. */
import { UNITS, UNIT_KINDS, type PriceRow, type UnitKind, type UnitStats } from '@empire/shared';
import { useState } from 'react';

export type Send = (event: string, payload?: object, done?: () => void) => void;

const number = (n: number) => Math.round(n).toLocaleString('tr-TR');
/** typed figures, the Turkish way too: "1.000" and "10 000" are thousands, a comma marks a fraction */
const typed = (text: string) => {
  const plain = text.replace(/\s/g, '');
  return Number((/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(plain) ? plain.replace(/\./g, '') : plain).replace(',', '.'));
};
const shown = (n: number) => String(Math.round(n * 100) / 100);

interface PriceDraft {
  kind: UnitKind;
  command: string;
  per: string;
  gold: string;
}
const priceDraft = (rows: PriceRow[]): PriceDraft[] => rows.map((r) => ({ kind: r.kind, command: r.command, per: String(r.per), gold: String(r.gold) }));

export function PriceEditor({ prices, stats, send }: { prices: PriceRow[]; stats: UnitStats; send: Send }) {
  // what is being typed stays put until it is saved or dropped, however often the server reports
  const [draft, setDraft] = useState<PriceDraft[]>();
  const rows = draft ?? priceDraft(prices);
  const done = () => setDraft(undefined);
  const change = (kind: UnitKind, patch: Partial<PriceDraft>) => setDraft(rows.map((r) => (r.kind === kind ? { ...r, ...patch } : r)));
  const attack = (row: PriceDraft) => (typed(row.gold) > 0 ? ((100 * (typed(row.per) || 0)) / typed(row.gold)) * stats[row.kind].attack : 0);
  return (
    <section>
      <h2>Asker fiyatları: hükümdar hazineden ne alır</h2>
      <table className="balance">
        <thead>
          <tr>
            <th>Asker</th>
            <th>Komut</th>
            <th>Kaç asker</th>
            <th>Kaç altın</th>
            <th>100 altınlık saldırı gücü</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.kind}>
              <td>{UNITS[row.kind].name}</td>
              <td>
                <code>!{row.command}</code>
              </td>
              <td>
                <input inputMode="numeric" aria-label={`${UNITS[row.kind].name}: kaç asker`} value={row.per} onChange={(e) => change(row.kind, { per: e.target.value })} />
              </td>
              <td>
                <input inputMode="numeric" aria-label={`${UNITS[row.kind].name}: kaç altın`} value={row.gold} onChange={(e) => change(row.kind, { gold: e.target.value })} />
              </td>
              <td>{number(attack(row))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="buttons">
        <button type="button" disabled={!draft} onClick={() => send('admin:prices', { prices: rows.map((r) => ({ kind: r.kind, per: typed(r.per), gold: typed(r.gold) })) }, done)}>
          Fiyatları kaydet
        </button>
        <button type="button" className="ghost" disabled={!draft} onClick={done}>
          Vazgeç
        </button>
        <button type="button" className="danger" onClick={() => confirm('Asker fiyatları varsayılana dönsün mü?') && send('admin:prices', {}, done)}>
          Varsayılana dön
        </button>
      </div>
      <p className="note">1 jeton hazineye 1 altın yazar. Kaydettiğiniz anda oyunda, ekrandaki rehberde ve kurallar sitesinde geçerli olur.</p>
    </section>
  );
}

type UnitDraft = Record<UnitKind, { attack: string; defence: string; versus: Partial<Record<UnitKind, string>> }>;
const unitDraft = (stats: UnitStats): UnitDraft =>
  Object.fromEntries(
    UNIT_KINDS.map((k) => [
      k,
      { attack: shown(stats[k].attack), defence: shown(stats[k].defence), versus: Object.fromEntries(Object.entries(stats[k].versus).map(([other, times]) => [other, shown(times)])) },
    ]),
  ) as UnitDraft;
const unitsOf = (draft: UnitDraft) =>
  Object.fromEntries(
    UNIT_KINDS.map((k) => [
      k,
      { attack: typed(draft[k].attack), defence: typed(draft[k].defence), versus: Object.fromEntries(Object.entries(draft[k].versus).map(([other, times]) => [other, typed(times!)])) },
    ]),
  );
const edge = (text: string) => (typed(text) > 1 ? 'strong' : typed(text) > 0 && typed(text) < 1 ? 'weak' : '');

export function UnitEditor({ stats, send }: { stats: UnitStats; send: Send }) {
  const [draft, setDraft] = useState<UnitDraft>();
  const rows = draft ?? unitDraft(stats);
  const done = () => setDraft(undefined);
  const change = (kind: UnitKind, patch: Partial<UnitDraft[UnitKind]>) => setDraft({ ...rows, [kind]: { ...rows[kind], ...patch } });
  return (
    <section>
      <h2>Asker güçleri ve üstünlükler</h2>
      <div className="scroll">
        <table className="balance matrix">
          <thead>
            <tr>
              <th>Birim</th>
              <th>Saldırı</th>
              <th>Savunma</th>
              {UNIT_KINDS.map((k) => (
                <th key={k} className="against" title={`${UNITS[k].name} karşısında`}>
                  <span>{UNITS[k].name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {UNIT_KINDS.map((kind) => (
              <tr key={kind}>
                <th>{UNITS[kind].name}</th>
                <td>
                  <input inputMode="decimal" aria-label={`${UNITS[kind].name}: saldırı`} value={rows[kind].attack} onChange={(e) => change(kind, { attack: e.target.value })} />
                </td>
                <td>
                  <input inputMode="decimal" aria-label={`${UNITS[kind].name}: savunma`} value={rows[kind].defence} onChange={(e) => change(kind, { defence: e.target.value })} />
                </td>
                {UNIT_KINDS.map((other) => (
                  <td key={other}>
                    <input
                      inputMode="decimal"
                      className={edge(rows[kind].versus[other] ?? '')}
                      placeholder="1"
                      aria-label={`${UNITS[kind].name}, ${UNITS[other].name} karşısında kaç kat`}
                      value={rows[kind].versus[other] ?? ''}
                      onChange={(e) => change(kind, { versus: { ...rows[kind].versus, [other]: e.target.value } })}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="buttons">
        <button type="button" disabled={!draft} onClick={() => send('admin:units', { units: unitsOf(rows) }, done)}>
          Güçleri kaydet
        </button>
        <button type="button" className="ghost" disabled={!draft} onClick={done}>
          Vazgeç
        </button>
        <button type="button" className="danger" onClick={() => confirm('Asker güçleri ve üstünlükler varsayılana dönsün mü?') && send('admin:units', {}, done)}>
          Varsayılana dön
        </button>
      </div>
      <p className="note">
        Sağdaki kareler: soldaki birim, üstteki birime karşı kaç kat vurur (boş = 1 kat). Üstünlük, karşıdaki ordunun o türden olan kısmına uygulanır. Kaydettiğiniz anda süren
        kuşatmalar da yeni değerlerle hesaplanır.
      </p>
    </section>
  );
}
