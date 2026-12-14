/** The panel's balance tables: what each gift sends, how hard each soldier strikes, and whom. */
import { UNITS, UNIT_KINDS, type Army, type GiftRow, type UnitKind, type UnitStats } from '@empire/shared';
import { useState } from 'react';

export type Send = (event: string, payload?: object, done?: () => void) => void;

const number = (n: number) => Math.round(n).toLocaleString('tr-TR');
/** typed figures: a comma works as well as a point */
const typed = (text: string) => Number(text.replace(',', '.'));
const shown = (n: number) => String(Math.round(n * 100) / 100);

interface Line {
  kind: UnitKind;
  count: string;
}
interface GiftDraft {
  gift: string;
  coins: number;
  lines: Line[];
}
const giftDraft = (rows: GiftRow[]): GiftDraft[] =>
  rows.map((r) => ({ gift: r.gift, coins: r.coins, lines: UNIT_KINDS.filter((k) => r.troops[k]).map((k) => ({ kind: k, count: String(r.troops[k]) })) }));
const troopsOf = (lines: Line[]): Partial<Army> => {
  const troops: Partial<Army> = {};
  for (const { kind, count } of lines) troops[kind] = (troops[kind] ?? 0) + (typed(count) || 0);
  return troops;
};

export function GiftEditor({ gifts, stats, send }: { gifts: GiftRow[]; stats: UnitStats; send: Send }) {
  // what is being typed stays put until it is saved or dropped, however often the server reports
  const [draft, setDraft] = useState<GiftDraft[]>();
  const rows = draft ?? giftDraft(gifts);
  const done = () => setDraft(undefined);
  const change = (gift: string, lines: Line[]) => setDraft(rows.map((r) => (r.gift === gift ? { ...r, lines } : r)));
  return (
    <section>
      <h2>Hediyeler: hangi hediye kaç asker gönderir</h2>
      <table className="balance">
        <thead>
          <tr>
            <th>Hediye</th>
            <th>Jeton</th>
            <th>Gönderdiği askerler</th>
            <th>Saldırı gücü</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.gift}>
              <td>{row.gift}</td>
              <td>{number(row.coins)}</td>
              <td>
                <div className="lines">
                  {row.lines.map((line, i) => (
                    <span className="line" key={i}>
                      <input
                        inputMode="numeric"
                        aria-label={`${row.gift}: sayı`}
                        value={line.count}
                        onChange={(e) => change(row.gift, row.lines.map((l, j) => (j === i ? { ...l, count: e.target.value } : l)))}
                      />
                      <select
                        aria-label={`${row.gift}: birim`}
                        value={line.kind}
                        onChange={(e) => change(row.gift, row.lines.map((l, j) => (j === i ? { ...l, kind: e.target.value as UnitKind } : l)))}
                      >
                        {UNIT_KINDS.map((k) => (
                          <option key={k} value={k}>
                            {UNITS[k].name}
                          </option>
                        ))}
                      </select>
                      <button type="button" className="ghost small" title="Bu birimi kaldır" onClick={() => change(row.gift, row.lines.filter((_, j) => j !== i))}>
                        ✕
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    className="ghost small"
                    onClick={() => change(row.gift, [...row.lines, { kind: UNIT_KINDS.find((k) => !row.lines.some((l) => l.kind === k)) ?? 'soldier', count: '' }])}
                  >
                    + birim
                  </button>
                </div>
              </td>
              <td>{number(row.lines.reduce((sum, l) => sum + (typed(l.count) || 0) * stats[l.kind].attack, 0))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="buttons">
        <button type="button" disabled={!draft} onClick={() => send('admin:gifts', { gifts: rows.map((r) => ({ gift: r.gift, troops: troopsOf(r.lines) })) }, done)}>
          Hediyeleri kaydet
        </button>
        <button type="button" className="ghost" disabled={!draft} onClick={done}>
          Vazgeç
        </button>
        <button type="button" className="danger" onClick={() => confirm('Hediye tablosu varsayılana dönsün mü?') && send('admin:gifts', {}, done)}>
          Varsayılana dön
        </button>
      </div>
      <p className="note">Kaydettiğiniz anda oyunda, ekrandaki hediye rehberinde ve kurallar sitesinde geçerli olur. Daha önce gelmiş askerler değişmez.</p>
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
