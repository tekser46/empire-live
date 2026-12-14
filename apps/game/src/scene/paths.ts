/** Polylines on the map that things walk, ride or sail along. */
export interface Path {
  points: [number, number, number][];
  lengths: number[];
  total: number;
}

export function makePath(points: [number, number, number][]): Path {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][2] - points[i - 1][2]));
  }
  return { points, lengths, total: lengths[lengths.length - 1] };
}

export function along(path: Path, s: number): { x: number; z: number; heading: number } {
  const clamped = Math.min(Math.max(s, 0), path.total - 0.001);
  let lo = 0;
  let hi = path.lengths.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path.lengths[mid] <= clamped) lo = mid;
    else hi = mid;
  }
  const a = path.points[lo];
  const b = path.points[hi];
  const t = (clamped - path.lengths[lo]) / Math.max(1e-6, path.lengths[hi] - path.lengths[lo]);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[2] + (b[2] - a[2]) * t, heading: Math.atan2(b[0] - a[0], b[2] - a[2]) };
}
