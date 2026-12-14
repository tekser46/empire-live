/**
 * Where TikTok draws over this stream on a phone, as measured on the broadcast itself: LIVE Studio,
 * watched on an iPhone (921x2000 screenshot, 14.12.2026). Only for judging the layout: add `tiktok` to the
 * address, as the panel's preview does. Never on the stream. Keep what must be read inside x 80-1000,
 * y 128-1320.
 */
export const SHOW_COVERED = new URLSearchParams(window.location.search).has('tiktok');

/** left, top, width, height on the 1080x1920 stage, and what stands there */
const BOXES: [number, number, number, number, string][] = [
  [64, 0, 462, 43, 'yayıncı adı · takip et'],
  [834, 0, 197, 30, 'izleyiciler'],
  [64, 58, 312, 53, 'lig sırası'],
  [548, 58, 222, 53, 'hediye hedefi'],
  [783, 58, 248, 53, 'görevler'],
  [40, 1340, 760, 495, 'sohbet'],
];

export function Covered() {
  if (!SHOW_COVERED) return null;
  return (
    <div className="covered">
      {/* outside the picture on that phone */}
      <i style={{ left: 0, top: 0, width: 37, height: 1920 }} />
      <i style={{ left: 1060, top: 0, width: 20, height: 1920 }} />
      <i style={{ left: 0, top: 1835, width: 1080, height: 85 }} />
      {BOXES.map(([left, top, width, height, name]) => (
        <i key={`${left}-${top}`} style={{ left, top, width, height }}>
          {name}
        </i>
      ))}
    </div>
  );
}
