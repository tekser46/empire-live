/**
 * The months' record, served at /sampiyonlar: each month's emperor, rulers, viziers and lands.
 * Viewers name themselves, so every name is escaped and the page runs no script.
 */
import { KINGDOMS, type SeasonRecord, type StateRecord } from '@empire/shared';

const escape = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const n = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 0 });
const land = (share: number) => `%${(share * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;
/** "2026-12" → "Aralık 2026" */
const monthName = (month: string) => new Date(`${month}-15T12:00:00`).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });

const row = (state: StateRecord, place: number) => `<tr>
<td class="num">${place + 1}</td>
<td><i class="dot" style="background:${KINGDOMS[state.id].color}"></i>${escape(state.title)}</td>
<td>${state.ruler ? `<b>${escape(state.ruler.title)} ${escape(state.ruler.nickname)}</b>${state.ruler.coins ? ` <small>${n(state.ruler.coins)} jeton</small>` : ''}` : '<small>taht boş</small>'}</td>
<td>${state.viziers.length ? state.viziers.map((v) => escape(v.nickname)).join(', ') : '<small>yok</small>'}</td>
<td class="num">${land(state.land)}</td>
<td class="num">${n(state.castles)}</td>
<td class="num">${n(state.palaces)}</td>
<td class="num">${n(state.points)}</td>
</tr>`;

const table = (states: StateRecord[]) => `<div class="scroll"><table>
<thead><tr><th class="num">Sıra</th><th>Devlet</th><th>Hükümdar</th><th>Vezirler</th><th class="num">Toprak</th><th class="num">Kale</th><th class="num">Saray</th><th class="num">Puan</th></tr></thead>
<tbody>${states.map(row).join('')}</tbody>
</table></div>`;

/** The crown of a month: its strongest state and that state's ruler. */
function crown(record: SeasonRecord, running: boolean): string {
  const champion = record.states[0];
  // nobody is champion of a month in which nothing was won
  if (!champion?.points) return `<p class="crown none">${running ? 'Bu ay henüz kimse puan almadı.' : 'Bu ay kimse puan almadı.'}</p>`;
  const emperor = champion.ruler;
  return `<div class="crown" style="border-color:${KINGDOMS[champion.id].color}">
<small>${running ? 'Şu an önde' : 'Ayın imparatoru ve şampiyonu'}</small>
<strong>${emperor ? `👑 ${escape(emperor.nickname)}` : 'Taht boş'}</strong>
<span>${escape(champion.title)} · toprak ${land(champion.land)} · ${n(champion.castles)} kale · ${n(champion.points)} puan</span>
</div>`;
}

export function championsPage(current: SeasonRecord, past: SeasonRecord[]): string {
  const month = (record: SeasonRecord, running: boolean) => `<section>
<h2>${monthName(record.month)}${running ? ' <em>devam ediyor</em>' : ''}</h2>
${crown(record, running)}
${table(record.states)}
</section>`;

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Empire Live şampiyonları</title>
<style>
:root { --night: #0b1022; --panel: #141c36; --line: #2b355c; --gold: #e8bd5e; --text: #eee7d4; --muted: #a2abc8; color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--night); color: var(--text); font: 16px/1.5 'Segoe UI', system-ui, sans-serif; }
main { width: min(1000px, 100%); margin: 0 auto; padding: 28px 16px 48px; }
h1, h2 { font-family: 'Palatino Linotype', Georgia, serif; color: var(--gold); line-height: 1.2; }
h1 { font-size: clamp(30px, 7vw, 46px); margin: 0 0 8px; }
h2 { font-size: 24px; margin: 0 0 12px; }
h2 em { font: 400 15px 'Segoe UI', system-ui, sans-serif; color: var(--muted); }
a { color: var(--gold); }
p { margin: 0 0 10px; }
section { padding: 26px 0; border-top: 1px solid var(--line); }
.crown { display: flex; flex-direction: column; gap: 2px; background: var(--panel); border: 2px solid var(--line); border-radius: 12px; padding: 14px 18px; margin-bottom: 14px; }
.crown small { color: var(--gold); letter-spacing: 2px; text-transform: uppercase; font-size: 13px; }
.crown strong { font: 700 30px/1.2 'Palatino Linotype', Georgia, serif; overflow-wrap: anywhere; }
.crown span { color: var(--muted); }
.crown.none { color: var(--muted); }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
th, td { text-align: left; padding: 8px 9px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { color: var(--muted); font-weight: 600; white-space: nowrap; }
.num { text-align: right; white-space: nowrap; }
small { color: var(--muted); }
.dot { display: inline-block; width: 11px; height: 11px; border-radius: 2px; margin-right: 8px; }
</style>
</head>
<body>
<main>
<p><img src="/brand/logo.webp" alt="Empire Live" style="width:min(320px,80%);height:auto"></p>
<h1>Şampiyonlar</h1>
<p>Her takvim ayı bir sezondur. Ay bitince devletler sıfırlanır; o ayın imparatoru, hükümdarları, vezirleri ve toprakları burada kalır. Toprak, haritadaki karaların ne kadarının devletin sınırları içinde olduğunu gösterir.</p>
<p><a href="/kurallar">← Oyunun kuralları</a></p>
${month(current, true)}
${past.map((record) => month(record, false)).join('\n')}
</main>
</body>
</html>
`;
}
