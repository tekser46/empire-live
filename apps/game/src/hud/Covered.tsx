/**
 * Where TikTok draws over an upright stream on a phone, as measured on a real broadcast (921×2000
 * screenshot, the picture filling the screen, so a strip at each side is cut off as well). Only for
 * judging the layout: add `tiktok` to the address, as the panel's preview does. Never on the stream.
 */
export const SHOW_COVERED = new URLSearchParams(window.location.search).has('tiktok');

/** left, top, width, height on the 1080×1920 stage, and what stands there */
const BOXES: [number, number, number, number, string][] = [
  [122, 125, 405, 72, 'yayıncı adı · takip et'],
  [672, 134, 285, 53, 'izleyiciler'],
  [122, 209, 221, 48, 'günlük sıra'],
  [540, 209, 191, 48, 'hediye hedefi'],
  [744, 209, 213, 108, 'lig kutusu'],
  [122, 270, 80, 79, 'kutu'],
  [122, 1230, 792, 500, 'sohbet'],
  [885, 1493, 72, 77, ''],
  [122, 1781, 835, 74, 'yorum yazma · hediyeler'],
];

export function Covered() {
  if (!SHOW_COVERED) return null;
  return (
    <div className="covered">
      {/* cut off at the sides on tall phones */}
      <i style={{ left: 0, top: 0, width: 98, height: 1920 }} />
      <i style={{ left: 982, top: 0, width: 98, height: 1920 }} />
      {BOXES.map(([left, top, width, height, name]) => (
        <i key={`${left}-${top}`} style={{ left, top, width, height }}>
          {name}
        </i>
      ))}
    </div>
  );
}
