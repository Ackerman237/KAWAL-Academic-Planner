/** Garis SVG (perintah M, L, C) menjadi deretan titik berjarak sama, supaya satu garis bisa berubah bentuk. */
export function samplePath(d: string, count: number, offsetX = 0, offsetY = 0, scale = 1): number[] {
  const tokens = d.match(/[MLC]|-?\d*\.?\d+/g) ?? [];
  const flat: [number, number][] = [];
  let i = 0;
  let command = 'M';
  let x = 0;
  let y = 0;
  const next = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[MLC]/.test(tokens[i]!)) command = tokens[i++]!;
    if (command === 'C') {
      const c = [next(), next(), next(), next(), next(), next()] as const;
      for (let s = 1; s <= 24; s++) {
        const t = s / 24;
        const m = 1 - t;
        const at = (p0: number, p1: number, p2: number, p3: number) =>
          m * m * m * p0 + 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t * p3;
        flat.push([at(x, c[0], c[2], c[4]), at(y, c[1], c[3], c[5])]);
      }
      x = c[4];
      y = c[5];
    } else {
      x = next();
      y = next();
      flat.push([x, y]);
    }
  }

  const lengths = [0];
  for (let p = 1; p < flat.length; p++) {
    lengths.push(lengths[p - 1]! + Math.hypot(flat[p]![0] - flat[p - 1]![0], flat[p]![1] - flat[p - 1]![1]));
  }
  const total = lengths[lengths.length - 1]!;
  const out: number[] = [];
  let seg = 1;
  for (let n = 0; n < count; n++) {
    const target = (total * n) / (count - 1);
    while (seg < flat.length - 1 && lengths[seg]! < target) seg++;
    const span = lengths[seg]! - lengths[seg - 1]!;
    const q = span <= 0 ? 0 : Math.min(1, (target - lengths[seg - 1]!) / span);
    const a = flat[seg - 1]!;
    const b = flat[seg]!;
    out.push(offsetX + (a[0] + (b[0] - a[0]) * q) * scale, offsetY + (a[1] + (b[1] - a[1]) * q) * scale);
  }
  return out;
}

/** Deretan [x, y, ...] menjadi `d`; `drawn` (0..1) untuk efek menggambar dari awal garis. */
export function polylinePath(points: readonly number[], drawn = 1): string {
  'worklet';
  const count = Math.round((points.length / 2) * drawn);
  if (count < 2) return '';
  let d = `M${points[0]!.toFixed(1)} ${points[1]!.toFixed(1)}`;
  for (let i = 1; i < count; i++) d += `L${points[i * 2]!.toFixed(1)} ${points[i * 2 + 1]!.toFixed(1)}`;
  return d;
}
