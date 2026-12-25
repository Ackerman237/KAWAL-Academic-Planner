/** Jarak pil ke tombol tambah: penuh mulai lebar `from`, lalu berkurang sebanyak lebar yang hilang. */
export function pillGap(width: number, full: number, min: number, from: number): number {
  return Math.max(min, Math.min(full, full - (from - width)));
}

// Tepi atas bilah menempel: lurus, lalu cekungan di bawah tombol tambah (44:3937).
// Titik lengkung diukur dari ekspor Figma, relatif ke pusat tombol; lebar cekungan 104, dalam 42.
export function notchEdge(width: number, center: number, top = 0, scale = 1): string {
  const p = (x: number, y: number) => `${center + x * scale} ${top + y * scale}`;
  return [
    `M0 ${top}`,
    `L${p(-52, 0)}`,
    `C${p(-42, 0)} ${p(-36.5, 10)} ${p(-31, 20)}`,
    `C${p(-24, 33)} ${p(-16, 42)} ${p(0, 42)}`,
    `C${p(16, 42)} ${p(24, 33)} ${p(31, 20)}`,
    `C${p(36.5, 10)} ${p(42, 0)} ${p(52, 0)}`,
    `L${width} ${top}`,
  ].join(' ');
}

export interface EdgeShadow {
  opacity: number;
  blur: number;
  /** Bayangan digeser ke atas sejauh ini. */
  lift: number;
}

/**
 * Bayangan lembut di sepanjang tepi, sebagai tumpukan garis tipis yang makin lebar.
 * boxShadow hanya mengenal kotak: di cekungan ia terpotong lurus dan meninggalkan bidang terang.
 */
export function edgeShadowStrokes({ opacity, blur, lift }: EdgeShadow): { width: number; opacity: number }[] {
  const reach = blur + lift;
  // Mendekati kabur Gauss dengan simpangan setengah `blur`.
  const at = (d: number) => (d >= reach ? 0 : opacity / (1 + Math.exp((1.7 * (d - lift)) / (blur / 2))));
  return Array.from({ length: reach }, (_, i) => ({ width: (i + 1) * 2, opacity: at(i) - at(i + 1) }));
}
