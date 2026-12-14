/** Small charts drawn by hand: one measure each, its own scale, a readout under the pointer. */
import type { ActivityMinute } from '@empire/shared';
import { useState } from 'react';

type Measure = 'coins' | 'likes' | 'comments' | 'follows' | 'shares';

const number = (n: number) => n.toLocaleString('tr-TR');
const clock = (t: number) => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const WIDTH = 600;
const HEIGHT = 92;
const TOP = 16;

export function Columns({ title, data, of }: { title: string; data: ActivityMinute[]; of: Measure }) {
  const [over, setOver] = useState<number>();
  const values = data.map((d) => d[of]);
  const max = Math.max(0, ...values);
  const total = values.reduce((sum, v) => sum + v, 0);
  const slot = WIDTH / Math.max(1, values.length);
  const bar = Math.min(24, slot - 2);
  const pointed = over === undefined ? undefined : data[over];
  return (
    <figure className="chart">
      <figcaption>
        <b>{title}</b>
        <span>{pointed ? `${clock(pointed.t)} · ${number(pointed[of])}` : `30 dakikada ${number(total)}`}</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT + 16}`}
        role="img"
        aria-label={`${title}: son 30 dakikada toplam ${number(total)}, en yoğun dakikada ${number(max)}`}
        onMouseLeave={() => setOver(undefined)}
      >
        <line className="grid" x1={0} x2={WIDTH} y1={TOP} y2={TOP} />
        <text className="tick" x={WIDTH} y={TOP - 4} textAnchor="end">
          {max ? number(max) : ''}
        </text>
        {values.map((value, i) => {
          const height = max && value ? Math.max(2, (value / max) * (HEIGHT - TOP)) : 0;
          const x = i * slot + (slot - bar) / 2;
          const y = HEIGHT - height;
          const r = Math.min(4, height, bar / 2);
          return (
            <g key={data[i]!.t} onMouseEnter={() => setOver(i)}>
              {/* the whole slot is the target, not only the bar */}
              <rect x={i * slot} y={0} width={slot} height={HEIGHT} fill="transparent" />
              {height > 0 && (
                <path
                  className={over === i ? 'bar on' : 'bar'}
                  d={`M${x},${HEIGHT} V${y + r} Q${x},${y} ${x + r},${y} H${x + bar - r} Q${x + bar},${y} ${x + bar},${y + r} V${HEIGHT} Z`}
                />
              )}
            </g>
          );
        })}
        <line className="axis" x1={0} x2={WIDTH} y1={HEIGHT} y2={HEIGHT} />
        <text className="tick" x={0} y={HEIGHT + 13}>
          30 dk önce
        </text>
        <text className="tick" x={WIDTH} y={HEIGHT + 13} textAnchor="end">
          şimdi
        </text>
      </svg>
    </figure>
  );
}

/** The same figures as a table, for reading them off. */
export function ActivityTable({ data }: { data: ActivityMinute[] }) {
  const busy = [...data].reverse().filter((d) => d.coins || d.likes || d.comments || d.follows || d.shares);
  return (
    <details>
      <summary>Sayılarla</summary>
      <table className="numbers">
        <thead>
          <tr>
            <th>Dakika</th>
            <th>Jeton</th>
            <th>Beğeni</th>
            <th>Yorum</th>
            <th>Takip</th>
            <th>Paylaşım</th>
          </tr>
        </thead>
        <tbody>
          {busy.map((d) => (
            <tr key={d.t}>
              <td>{clock(d.t)}</td>
              <td>{number(d.coins)}</td>
              <td>{number(d.likes)}</td>
              <td>{number(d.comments)}</td>
              <td>{number(d.follows)}</td>
              <td>{number(d.shares)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!busy.length && <p className="note">Son 30 dakikada bir şey olmadı.</p>}
    </details>
  );
}
