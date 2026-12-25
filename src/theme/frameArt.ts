/**
 * Gambar bingkai foto (2026-12-25, rancangan disetujui pemilik; tidak ada di Figma).
 * Ilustrasi SVG di bidang 120 x 120 (boleh lewat sampai `MARGIN` ke tiap sisi), foto bulat bergaris
 * tengah 72 di tengah. Tiap bingkai punya lapisan
 * di belakang dan di depan foto; warnanya bagian dari gambar, jadi sama di semua palet dan mode.
 */
import type { FrameId, RingId } from '../domain/avatarFrame.ts';
import { FLAME_COLORS, flameTongue, kayoBody } from './kayoArt.ts';
import { KAWAL_ALARM, KAWAL_FRAME, KAWAL_STORY } from './tokens.ts';

export interface FrameArt {
  back?: string;
  front?: string;
  /** Cincinnya sudah jadi bagian gambar, jadi warna cincin pilihan pengguna tidak dipakai. */
  ownRing?: boolean;
}

const C = 60;
const MARGIN = (KAWAL_FRAME.box - 2 * C) / 2;
/** Tengah garis cincin: tepat di luar foto. */
const RING = 39.5;

const at = (deg: number, r: number): [number, number] => {
  const rad = (deg * Math.PI) / 180;
  return [C + r * Math.cos(rad), C + r * Math.sin(rad)];
};
const xy = (deg: number, r: number) => at(deg, r).map((n) => n.toFixed(1)).join(' ');
const arc = (from: number, to: number, r: number) =>
  `M${xy(from, r)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${xy(to, r)}`;
const line = (d: string, color: string, width: number) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Busur berujung rata, untuk sambungan yang harus pas. */
const band = (from: number, to: number, r: number, color: string, width: number) =>
  `<path d="${arc(from, to, r)}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
const fill = (d: string, color: string) => `<path d="${d}" fill="${color}"/>`;
const dot = (x: number, y: number, r: number, color: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const ring = (color: string, width: number, r = RING) =>
  `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const flip = (art: string) => `<g transform="translate(120 0) scale(-1 1)">${art}</g>`;
const both = (art: string) => art + flip(art);
const star = (x: number, y: number, r: number, color: string) =>
  fill(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, color);
/** Daun dua nada; pangkalnya di (sudut, jarak) dari tengah foto. */
const leaf = (deg: number, r: number, rotate: number, scale: number, light: string, dark: string) =>
  `<g transform="translate(${xy(deg, r)}) rotate(${rotate}) scale(${scale})">` +
  fill('M0 0C3 -8 13 -10 21 -4C16 5 6 7 0 0Z', light) +
  fill('M0 0C6 -2 14 -4 21 -4C16 5 6 7 0 0Z', dark) +
  '</g>';
const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

function sprout(): FrameArt {
  const [stem, light, dark, tip] = ['#4F8A48', '#8CC46F', '#5E9E52', '#A6D77F'];
  const vine = range(95, 430, 5).map((deg, i) => `${i ? 'L' : 'M'}${xy(deg, RING + 1 + 3.2 * Math.sin((deg * 7 * Math.PI) / 180))}`);
  const leaves = [
    [118, 130, 0.62], [150, 165, 0.7], [178, 205, 0.8], [208, 232, 0.72],
    [318, -10, 0.72], [350, 20, 0.8], [18, 45, 0.7], [48, 72, 0.6],
  ].map(([deg, rotate, scale]) => leaf(deg!, 43, rotate!, scale!, light, dark));
  return {
    front:
      line(vine.join(''), stem, 3.2) +
      leaves.join('') +
      line('M60 23C59 18 60 14 61 11', stem, 3.4) +
      leaf(-88, 48, -28, 1.05, tip, '#6DB058') +
      flip(leaf(-90, 46, -14, 0.85, light, dark)) +
      dot(22, 83, 4.5, '#FBE3EA') +
      dot(22, 83, 1.8, '#FFD84D'),
  };
}

function cat(): FrameArt {
  const [fur, stripe, cream, page, rule] = ['#E59A52', '#B96F30', '#FBEAD2', '#FBF6E8', '#C9BFA6'];
  const ear = fill('M23 47C17 30 19 13 26 8C35 9 47 16 55 24Z', fur) + fill('M28 34C25 25 26 17 29 15C35 17 41 21 45 25Z', '#F6C6B4');
  const paw = `<ellipse cx="32" cy="92" rx="8" ry="6.5" fill="${cream}"/>` + line('M29 94v3M33 95v3', '#C97F3C', 1.4);
  return {
    ownRing: true,
    back: line('M95 82C113 84 116 64 106 55', '#C97F3C', 8) + line('M107 58L106 55', cream, 8) + both(ear),
    front:
      ring(fur, 8) +
      line('M60 17v8M51 19l2 7M69 19l-2 7M19 56l7 1M19 65l7-1M101 56l-7 1M101 65l-7-1', stripe, 3) +
      fill('M60 96C52 89 40 88 30 91V108C40 105 52 106 60 112C68 106 80 105 90 108V91C80 88 68 89 60 96Z', '#54796B') +
      fill('M60 95C52 88 42 87 33 89V104C42 102 52 103 60 109C68 103 78 102 87 104V89C78 87 68 88 60 95Z', page) +
      line('M60 95v14M39 94q8-1 15 3M39 99q8-1 15 3M81 94q-8-1-15 3M81 99q-8-1-15 3', rule, 1.5) +
      both(paw),
  };
}

function owl(): FrameArt {
  const [feather, dark, mid, light, gold] = ['#8A6A4F', '#6E5140', '#B08D6B', '#C9A884', '#F2B63C'];
  const wing = fill('M25 44C7 54 5 82 27 101C31 92 27 86 24 78C20 66 21 54 25 44Z', dark) + line('M14 63C15 74 19 82 26 88M11 72C13 82 18 90 25 95', '#9A7759', 2);
  const down = range(25, 155, 13).map((deg, i) => {
    const [x, y] = at(deg, 41);
    return dot(+x.toFixed(1), +y.toFixed(1), 5.2, i % 2 ? mid : light);
  });
  const face =
    dot(45, 25, 8.5, '#FBF6E8') + dot(46.5, 26, 4.6, '#2B211B') + dot(48, 24, 1.5, '#FFFFFF') +
    fill('M36.5 24C38 14 52 14 53.5 23C48 20 42 20 36.5 24Z', dark) +
    line('M49 103v5M53 104v5', gold, 3.4);
  return {
    ownRing: true,
    back: both(wing),
    front:
      ring(feather, 8) +
      down.join('') +
      fill('M24 41C20 25 21 13 25 6C33 14 44 16 60 16C76 16 87 14 95 6C99 13 100 25 96 41C88 30 74 31 60 38C46 31 32 30 24 41Z', feather) +
      fill('M33 17C42 21 52 22 60 29C68 22 78 21 87 17C80 27 70 28 60 35C50 28 40 27 33 17Z', mid) +
      both(face) +
      fill('M60 28C64 30 64 35 60 39C56 35 56 30 60 28Z', gold),
  };
}

function toga(): FrameArt {
  const [paper, gold, red] = ['#FBF6E8', '#FFD84D', '#C4524A'];
  return {
    front:
      ring('#D9A928', 1.6, 36.8) +
      '<g transform="rotate(-9 60 20)">' +
      fill('M38 20V32C46 40 74 40 82 32V20Z', '#1B3129') +
      fill('M22 15C22 17 57 30 60 30C63 30 98 17 98 15V18C97 20 63 33 60 33C57 33 23 20 22 18Z', '#16281F') +
      fill('M60 2C62 2 97 13 98 15C98 17 63 30 60 30C57 30 22 17 22 15C23 13 58 2 60 2Z', '#2F5446') +
      line('M60 2C62 2 97 13 98 15M60 2C58 2 23 13 22 15', '#6F9A86', 1.2) +
      line('M60 15C74 16 86 18 90 21C94 27 90 34 93 41', gold, 2.4) +
      fill('M89 40L97 39L99 52C95 54 91 54 88 53Z', '#F2B63C') +
      `<ellipse cx="60" cy="15" rx="4" ry="2.2" fill="${gold}"/></g>` +
      '<g transform="rotate(-14 60 101)">' +
      `<rect x="36" y="94" width="48" height="14" rx="7" fill="${paper}" stroke="#C9BC94" stroke-width="1.2"/><ellipse cx="80" cy="101" rx="4" ry="7" fill="#E4D9BC"/>` +
      line('M80 98a2.5 3.5 0 1 0 1 5', '#B9A97F', 1.3) +
      fill('M57 106L52 117L59 113L64 118L62 106Z', '#A83F38') +
      `<rect x="55" y="93.5" width="8" height="15" fill="${red}"/></g>`,
  };
}

function diligent(): FrameArt {
  const [light, mid, dark] = ['#A9CF6B', '#7FB04E', '#578A3C'];
  const branch = [
    [108, 0.62], [124, 0.76], [141, 0.86], [158, 0.92], [175, 0.9], [192, 0.84], [209, 0.74], [225, 0.6],
  ].map(([deg, scale]) => leaf(deg!, 40, deg! + 58, scale!, light, mid) + leaf(deg! + 7, 40, deg! + 128, scale! * 0.86, mid, dark));
  return {
    front:
      both(line(arc(98, 228, 40), dark, 2.4) + branch.join('')) +
      fill('M48 98L41 117L50 114L55 119L60 104L65 119L70 114L79 117L72 98Z', '#C4524A') +
      dot(60, 98, 13, '#E3A92E') +
      dot(60, 98, 10.5, '#FFD84D') +
      line('M54 98.5L58.5 103L67 94', '#7A5510', 3.2),
  };
}

function ember(): FrameArt {
  const [red, orange, yellow, wood, lightWood] = ['#D9482B', '#F58A2E', '#FFD84D', '#7B5236', '#99694A'];
  /** Lidah api dari kiri bawah lewat atas ke kanan bawah, paling tinggi di puncak. */
  const flames = (height: number, color: string, lean: number) => {
    const [from, count, base] = [150, 11, 41];
    const step = 240 / count;
    let d = `M${xy(from, base)}`;
    for (let i = 0; i < count; i++) {
      const deg = from + i * step;
      const h = height * (1 - Math.abs((i + 0.5) / count - 0.5) * 1.1) * (i % 2 ? 0.72 : 1);
      d += `Q${xy(deg + step * 0.15, base + h * 0.55)} ${xy(deg + step * lean, base + h)}`;
      d += `Q${xy(deg + step * 0.72, base + h * 0.4)} ${xy(deg + step, base)}`;
    }
    return fill(`${d}A${base} ${base} 0 1 0 ${xy(from, base)}Z`, color);
  };
  return {
    ownRing: true,
    back: flames(24, red, 0.62) + flames(16, orange, 0.5) + flames(9, yellow, 0.42),
    front:
      ring(orange, 7) +
      band(20, 160, RING, red, 7) +
      line('M39 99L83 111', wood, 8) +
      line('M81 99L37 111', lightWood, 8) +
      dot(37, 111, 2.4, '#E4C39F') + dot(83, 111, 2.4, '#E4C39F') +
      dot(16, 36, 2, orange) + dot(103, 30, 1.7, orange),
  };
}

function stars(): FrameArt {
  const points: [number, number][] = [[100, 45], [128, 42], [152, 47], [180, 42], [205, 46]];
  const small: [number, number][] = [[20, 44], [45, 41], [72, 46], [240, 44], [262, 41], [345, 44]];
  return {
    ownRing: true,
    front:
      ring('#8FA0DC', 1.5, 50.2) +
      ring('#2C3A6B', 13, 43.2) +
      ring('#4A5C9C', 5, 38.8) +
      line(`M${points.map(([deg, r]) => xy(deg, r)).join('L')}`, '#9FB0E6', 1.3) +
      points.map(([deg, r], i) => star(+at(deg, r)[0].toFixed(1), +at(deg, r)[1].toFixed(1), i % 2 ? 4.5 : 6.5, '#FFE99A')).join('') +
      small.map(([deg, r]) => dot(+at(deg, r)[0].toFixed(1), +at(deg, r)[1].toFixed(1), 1.5, '#DDE4FF')).join('') +
      fill('M88 6C76 10 72 26 82 35C91 43 106 39 110 28C103 33 94 31 90 25C86 19 85 12 88 6Z', '#FFD84D') +
      fill('M82 35C91 43 106 39 110 28C104 35 91 37 82 35Z', '#E3A92E') +
      star(103, 13, 6, '#FFE99A'),
  };
}

function rabbit(): FrameArt {
  const [fur, cream, pink] = ['#B7A08F', '#F4ECE2', '#F3C9C4'];
  const paw = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="6.5" fill="${cream}" stroke="#CDB9A6" stroke-width="1.2"/>`;
  return {
    ownRing: true,
    back:
      fill('M41 28C28 14 28 -1 36 1C45 3 51 14 52 25Z', fur) +
      fill('M42 22C35 13 34 6 37 6C42 8 46 15 47 22Z', pink) +
      fill('M68 25C69 12 76 3 84 4C93 6 99 18 100 28C93 27 88 22 85 17C83 21 80 25 77 28Z', fur) +
      fill('M84 5C93 7 99 18 100 28C93 27 87 21 84 14Z', '#D9C7B8') +
      dot(99, 84, 9.8, '#CDB9A6') +
      dot(99, 84, 8.6, cream),
    front:
      ring(fur, 8) +
      band(65, 115, RING, cream, 8) +
      '<g transform="rotate(-24 60 100)">' +
      fill('M40 100C44 92 66 92 84 100C66 108 44 108 40 100Z', '#EE8A3C') +
      line('M52 95v4M61 101v4M68 96v3', '#C96A22', 1.6) +
      fill('M41 100C32 91 27 94 27 97C32 98 32 100 27 103C29 108 36 107 41 100Z', '#6DB058') +
      '</g>' +
      paw(45, 98) +
      paw(74, 97),
  };
}

function dawn(): FrameArt {
  const [orange, yellow] = ['#F6A93B', '#FFD84D'];
  const rays = range(-180, 0, 15).map((deg, i) => {
    const long = i % 2 === 0;
    const [side, tip] = long ? [54, 58] : [49, 51];
    return fill(`M${xy(deg - 4.5, 42)}Q${xy(deg - 2, side)} ${xy(deg, tip)}Q${xy(deg + 2, side)} ${xy(deg + 4.5, 42)}Z`, long ? orange : yellow);
  });
  const cloud = (d: string, color: string, edge: string) => `<path d="${d}" fill="${color}" stroke="${edge}" stroke-width="1.5"/>`;
  return {
    ownRing: true,
    back: rays.join(''),
    front:
      ring(yellow, 8) +
      ring(orange, 1.8, 43) +
      cloud('M10 96C6 86 17 80 22 85C26 75 41 77 42 86C50 82 57 90 53 97C50 102 14 103 10 96Z', '#FFFFFF', '#CBDCE6') +
      cloud('M58 104C54 97 63 91 68 94C72 84 88 86 89 94C98 89 108 97 103 105C99 110 62 110 58 104Z', '#E6F0F6', '#B9CEDB'),
  };
}

function pencil(): FrameArt {
  const [body, shine, shade, metal, metalDark] = ['#F2B63C', '#FFD84D', '#D08F22', '#AEB9BD', '#7F8C91'];
  return {
    ownRing: true,
    front:
      band(70, 340, 41, body, 12) +
      band(70, 340, 44.5, shine, 5) +
      band(70, 340, 37, shade, 3) +
      band(56, 70, 41, metal, 13) +
      band(61, 63, 41, metalDark, 13) +
      band(66, 68, 41, metalDark, 13) +
      band(44, 56, 41, '#EE9AA2', 12) +
      fill(
        `M${xy(340, 47)}Q${xy(350, 46.5)} ${xy(364, 40)}Q${xy(350, 36.5)} ${xy(340, 35)}Q${xy(344, 38)} ${xy(341, 41)}Q${xy(344, 44)} ${xy(340, 47)}Z`,
        '#F3D9B1'
      ) +
      fill(`M${xy(355, 44.5)}Q${xy(360, 43)} ${xy(364, 40)}Q${xy(359, 38)} ${xy(355, 37.5)}Z`, '#33302C'),
  };
}

function summit(): FrameArt {
  const snow = '#FBF6E8';
  return {
    front:
      fill('M6 106C14 92 22 84 30 74C36 82 40 86 45 92C52 100 60 101 66 95C74 86 82 76 90 66C98 80 108 94 114 106C90 118 30 118 6 106Z', '#4C8073') +
      fill('M90 66C98 80 108 94 114 106C106 110 98 112 90 113C94 98 88 86 90 66ZM30 74C36 82 40 86 45 92C48 96 52 98 56 98C52 106 46 112 40 113C40 98 34 88 30 74Z', '#386256') +
      fill('M90 66C85 72 81 77 77 82C82 81 84 86 88 83C92 87 95 81 100 83C96 77 93 71 90 66ZM30 74C26 79 23 82 20 86C25 85 27 89 30 86C34 89 36 85 40 86C36 82 33 78 30 74Z', snow) +
      line('M90 67V40', '#7A5B3E', 2.6) +
      fill('M91 41C98 37 103 46 112 42C109 47 110 51 113 55C104 58 99 50 91 54Z', '#E0655B'),
  };
}

function rocket(): FrameArt {
  const [sky, orange, yellow, red, white] = ['#5FA8D8', '#F58A2E', '#FFD84D', '#C4524A', '#FBF6E8'];
  return {
    ownRing: true,
    back: star(18, 30, 7, yellow) + star(30, 14, 4, yellow),
    front:
      ring(sky, 8) +
      band(75, 300, RING, orange, 8) +
      line(arc(120, 300, 41.5), yellow, 4) +
      dot(24, 92, 8, '#E3EAEE') + dot(49, 106, 8, '#E3EAEE') + dot(35, 101, 10, '#F7FAFB') +
      '<g transform="translate(99 21) rotate(45) scale(0.82)">' +
      fill('M-8 12C-17 14 -17 23 -15 27C-11 22 -8 21 -5 20ZM8 12C17 14 17 23 15 27C11 22 8 21 5 20Z', red) +
      fill('M-5 20C-7 27 -2 29 0 35C2 29 7 27 5 20Z', yellow) +
      `<path d="M0 -25C11 -16 13 4 7 20H-7C-13 4 -11 -16 0 -25Z" fill="${white}" stroke="#CFC6AE" stroke-width="1"/>` +
      fill('M0 -25C5 -21 8 -15 9.5 -8H-9.5C-8 -15 -5 -21 0 -25Z', '#E0655B') +
      `<circle cx="0" cy="2" r="5" fill="${sky}" stroke="#2F5A8A" stroke-width="2"/></g>`,
  };
}

function plane(): FrameArt {
  const [paper, fold] = ['#FBF6E8', '#C5BDA8'];
  return {
    front:
      `<path d="M8 84C2 50 20 16 54 12C70 10 78 18 74 25C70 31 60 27 64 20C68 13 80 12 88 15" stroke="#4FA79F" stroke-width="2.4" stroke-dasharray="5 5" stroke-linecap="round" fill="none"/>` +
      `<path d="M84 23L118 3L105 42L97 30Z" fill="${paper}" stroke="${fold}" stroke-width="1"/>` +
      fill('M118 3L97 30L95 43L102 35Z', '#CFC6AE') +
      `<path d="M118 3L84 23L97 30Z" fill="#FFFFFF" stroke="${fold}" stroke-width="1"/>` +
      `<path d="M10 102C8 94 18 90 23 95C27 87 40 89 41 97C48 95 51 105 45 107H14C11 107 10 105 10 102Z" fill="#E3F0F0" stroke="#A9CFCB" stroke-width="1.3"/>`,
  };
}

function headphone(): FrameArt {
  const [shell, shine, pad, note] = ['#3D4470', '#7C86C2', '#F2A65A', '#E0655B'];
  const cup =
    `<rect x="5" y="49" width="19" height="34" rx="9" fill="${shell}" stroke="${shine}" stroke-width="1.2"/>` +
    `<rect x="19" y="52" width="8" height="28" rx="4" fill="${pad}"/>` +
    line('M10.500 58v11', '#A6AEDD', 3);
  return {
    front:
      line(arc(184, 356, 45), shine, 11.5) +
      line(arc(184, 356, 45), shell, 9.5) +
      line(arc(200, 340, 47), shine, 3) +
      line('M106 83C107 98 96 108 80 104', shine, 4.4) +
      line('M106 83C107 98 96 108 80 104', shell, 2.8) +
      both(cup) +
      `<rect x="69" y="98" width="14" height="8" rx="4" fill="${shine}"/>` +
      line('M30 107V95L42 92V104', note, 2.6) +
      `<ellipse cx="27" cy="107" rx="4" ry="3" fill="${note}"/><ellipse cx="39" cy="104" rx="4" ry="3" fill="${note}"/>`,
  };
}

function gear(): FrameArt {
  const [light, dark, steel] = ['#8FA3AD', '#748993', '#5B6F79'];
  const teeth = range(0, 330, 30).map((deg) =>
    fill(`M${xy(deg - 8, 42)}L${xy(deg - 5.5, 53)}Q${xy(deg, 55)} ${xy(deg + 5.5, 53)}L${xy(deg + 8, 42)}Z`, deg >= 180 ? light : dark)
  );
  return {
    ownRing: true,
    back: teeth.join(''),
    front:
      ring(light, 9, 40.5) +
      ring(steel, 2, 37) +
      line(arc(190, 330, 42), '#C3D0D6', 2.5) +
      '<g transform="rotate(-32 60 102)">' +
      '<rect x="42" y="97.5" width="42" height="9" rx="4.5" fill="#F2B63C"/>' +
      fill('M46 91C36 88 27 94 27 102C27 110 36 116 46 113L40 107V97Z', '#F2B63C') +
      line('M50 100.500H78', '#FFE08A', 2) +
      dot(79, 102, 1.8, '#A8761A') +
      '</g>',
  };
}

// Bingkai Kayo dan benda (acuannya `design-refs/kayo/contoh-pose.html`, bagian 4)
const { line: YELLOW, lineShade: YELLOW_DARK, paper: PAPER } = KAWAL_STORY;
const [RED, RED_DARK, BLUE, TAN, SAGE] = ['#C4524A', '#A63F38', '#4F7F8F', '#C98A4B', '#7FA88B'];

const box = (x: number, y: number, w: number, h: number, r: number, color: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" ${extra}/>`;
/** Cincin tiga nada: badan, tepi dalam, tepi luar. */
const rim = (main: string, inner: string, outer: string) => ring(main, 8.4, 40) + ring(inner, 2.2, 36.9) + ring(outer, 1.8, 43.2);
/** Bintang gemuk bersudut lima. */
const sticker = (x: number, y: number, scale: number, color: string, rotate = 0) =>
  `<path transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})" d="M0 -10L2.9 -3.5L10 -3L4.5 1.6L6.2 8.6L0 4.8L-6.2 8.6L-4.5 1.6L-10 -3L-2.9 -3.5Z" fill="${color}" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>`;
/** Tangan kecil: garis tebal dengan tepi gelap. */
const arm = (d: string, width: number) => line(d, YELLOW_DARK, width + 3) + line(d, YELLOW, width);
const kayoAt = (x: number, y: number, rotate: number, scale: number, art: string) =>
  `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale}) translate(-52 -66)">${art}</g>`;
/** Bayangan Kayo yang jatuh di foto. */
const kayoShade = (id: string, x: number, y: number, rotate: number, scale: number) =>
  `<defs><clipPath id="${id}"><circle cx="${C}" cy="${C}" r="36"/></clipPath></defs>` +
  `<g clip-path="url(#${id})" opacity="0.16">${kayoAt(x, y, rotate, scale, box(-4, 8, 112, 112, 28, '#14261D'))}</g>`;
/** Kilau kaca di kiri atas foto. */
const glass = (opacity = 0.5) => `<g opacity="${opacity}">${line('M31 53Q34 38 47 32', '#FFFFFF', 4)}${dot(29.5, 61, 2.2, '#FFFFFF')}</g>`;

function peek(): FrameArt {
  return {
    ownRing: true,
    back: sticker(17, 25, 0.8, YELLOW, -14) + sticker(30, 11, 0.45, TAN, 10) + sticker(8, 42, 0.4, SAGE, 20),
    front:
      rim('#8FA5AE', '#66808B', '#DCE8EC') +
      kayoShade('peekShade', 91.5, 92, -20, 0.45) +
      kayoAt(94, 93.5, -20, 0.42, kayoBody({ mood: 'happy' })) +
      arm('M70.5 96.5Q71.5 100 74.5 101.5', 6.5) +
      arm('M97.5 69.5Q100.5 70.5 102 73.5', 6.5),
  };
}

function hug(): FrameArt {
  const heart = 'M0 14C-24 -4 -14 -19 0 -8C14 -19 24 -4 0 14Z';
  const loops = [33, 79].map((x) => box(x, -3, 8, 20, 4, 'none', `stroke="${YELLOW}" stroke-width="4.2"`)).join('');
  return {
    ownRing: true,
    back: loops + box(8, 5, 104, 113, 28, YELLOW_DARK) + box(8, 5, 104, 106, 28, YELLOW),
    front:
      ring(YELLOW_DARK, 4, 39.5) +
      ring(PAPER, 3.4, 37) +
      line('M29 17.5Q35 8 41 17.5M79 17.5Q85 8 91 17.5', KAWAL_ALARM.screen.bg, 4.2) +
      arm('M9 74Q14 100 47 103', 12) +
      arm('M111 74Q106 100 73 103', 12) +
      `<g transform="translate(60 101)">${fill(heart, RED_DARK)}<g transform="translate(0 -1.6)">${fill(heart, RED)}</g>` +
      `${line('M-9 -5Q-9 -9 -5.5 -9.5', '#F2B7B0', 2.6)}</g>`,
  };
}

function torch(): FrameArt {
  /** Lidah api makin besar dari bawah kiri ke arah Kayo di kanan atas. */
  const tongues = (grow: number, color: string) =>
    range(0, 10, 1)
      .map((i) => {
        const deg = 100 + i * 17;
        return `<g transform="translate(${xy(deg, 41)}) rotate(${deg + 56}) scale(${((0.16 + i * 0.031) * grow).toFixed(3)})">${flameTongue(color)}</g>`;
      })
      .join('');
  return {
    ownRing: true,
    back: tongues(1.5, FLAME_COLORS[0]) + tongues(1, FLAME_COLORS[1]),
    front:
      rim('#F5862B', '#D9482B', '#FFC65C') +
      sticker(20, 103, 0.36, YELLOW) +
      dot(9, 88, 2.2, TAN) +
      kayoShade('torchShade', 92.5, 35, 16, 0.41) +
      kayoAt(95, 31, 16, 0.39, kayoBody({ mood: 'eager', lookX: -0.5, lookY: 0.5 }, true)),
  };
}

function magnifier(): FrameArt {
  return {
    ownRing: true,
    back:
      '<g transform="rotate(-45 60 60)">' +
      box(55, 97, 10, 14, 2, '#C9CFCB') + box(60, 97, 5, 14, 2, '#98A39D') +
      box(52, 107, 16, 40, 7.5, '#6E4526') + box(52, 107, 11, 40, 5.5, '#A06B34') + box(54.5, 112, 3, 26, 1.5, '#CF9A5E') +
      box(51, 105, 18, 6, 3, '#F2B632') + box(51, 140, 18, 5, 2.5, '#F2B632') +
      '</g>',
    front:
      ring('#33596A', 9, 41.5) +
      ring(BLUE, 6.5, 42.5) +
      ring('#264654', 2, 37) +
      line('M25 38Q34 22 52 18', '#A9CBD6', 2.8) +
      glass() +
      sticker(97, 20, 0.62, YELLOW, 12) +
      sticker(108, 34, 0.32, TAN, -8),
  };
}

function clock(): FrameArt {
  const bell = (side: number) =>
    `<g transform="translate(${C + side * 29} 17) rotate(${side * 36})">${fill('M-17 9C-17 -13 17 -13 17 9Z', '#D9A422')}` +
    `${fill('M-17 7C-17 -15 17 -15 17 7Z', YELLOW)}${line('M-10 1Q-9 -6 -3 -8', '#FFF0B0', 2.6)}${dot(0, -11, 3.2, RED_DARK)}</g>`;
  const ticks = range(0, 11, 1).map((i) => box(59, 19.5, 2, i % 3 ? 3 : 5, 1, '#33443C', `transform="rotate(${i * 30} ${C} ${C})"`));
  return {
    ownRing: true,
    back:
      line('M31 95L21 112M89 95L99 112', '#6B2B27', 8) +
      line('M31 95L22 110M89 95L98 110', RED_DARK, 5) +
      bell(-1) +
      bell(1) +
      line('M60 17V5', '#6B2B27', 5) +
      box(51, 0, 18, 8, 4, RED_DARK),
    front:
      `<circle cx="${C}" cy="61.5" r="41.5" fill="none" stroke="#8E332D" stroke-width="10"/>` +
      ring(RED, 9.5, 41.5) +
      ring(PAPER, 4, 38) +
      ticks.join('') +
      line('M22 40Q30 24 46 18', '#EFA39C', 2.6) +
      line('M10 34Q5 28 6 20M110 34Q115 28 114 20', TAN, 3),
  };
}

function camera(): FrameArt {
  return {
    ownRing: true,
    back:
      box(38, 3, 44, 20, 7, '#22302A') + box(41, 6, 38, 14, 5, '#3E5249') + box(16, 9, 15, 10, 3, RED_DARK) +
      box(3, 15, 114, 96, 17, '#1B2822') + box(3, 15, 114, 90, 17, '#3E5249') +
      box(3, 34, 114, 50, 0, '#2C3B34') + box(3, 34, 114, 2.5, 0, '#5A7166') +
      box(91, 20, 17, 10, 3.5, '#DCEBEE') + box(93, 22, 6, 6, 2, '#FFFFFF') + dot(15, 26, 3.6, YELLOW) + box(8, 92, 20, 7, 3.5, RED),
    front:
      `<circle cx="${C}" cy="61.5" r="42.5" fill="none" stroke="#14201A" stroke-width="7"/>` +
      ring('#C9CFCB', 7.5, 42) +
      ring('#22302A', 4.5, 38.5) +
      line('M24 44Q32 26 50 20', '#FFFFFF', 2.6) +
      glass(0.4),
  };
}

function bulb(): FrameArt {
  const rays = range(0, 4, 1).map((i) => box(58, i % 2 ? -3 : -1, 4, i % 2 ? 10 : 8, 2, TAN, `transform="rotate(${(i - 2) * 31} 60 58)"`));
  return {
    ownRing: true,
    back:
      rays.join('') +
      fill('M41 90H79L76 107H44Z', '#E0AE2B') +
      box(43, 101, 34, 6, 3, '#98A39D') + box(43, 101, 34, 3.5, 1.75, '#C9CFCB') +
      box(45, 107, 30, 6, 3, '#7F8B85') + box(45, 107, 30, 3.5, 1.75, '#B4BDB8') +
      fill('M50 113H70Q68 120 60 120Q52 120 50 113Z', '#33443C'),
    front:
      `<circle cx="${C}" cy="59.5" r="42" fill="none" stroke="${YELLOW_DARK}" stroke-width="10"/>` +
      `<circle cx="${C}" cy="58.5" r="42" fill="none" stroke="${YELLOW}" stroke-width="8"/>` +
      ring('#FFF3BF', 3, 37) +
      line('M24 40Q32 25 48 19', '#FFF6D2', 3.2) +
      glass() +
      line('M48 98V103M54 100V104M66 100V104M72 98V103', '#B98A18', 2.4),
  };
}

/** Kertas warna di sekeliling bingkai hadiah Misi pertama. */
export const CONFETTI_BOX = { w: 260, h: 172 } as const;
export const confettiSvg = () =>
  `<svg viewBox="0 0 ${CONFETTI_BOX.w} ${CONFETTI_BOX.h}">` +
  ([[30, 40, RED], [58, 16, YELLOW], [212, 18, BLUE], [236, 52, TAN], [18, 96, SAGE], [244, 104, RED], [190, 8, SAGE], [84, 4, BLUE]] as const)
    .map(([x, y, color], i) => box(x, y, 11, 6, 2, color, `transform="rotate(${i * 49} ${x} ${y})"`))
    .join('') +
  '</svg>';

export const FRAME_ART: Record<FrameId, FrameArt> = {
  plain: {},
  peek: peek(),
  hug: hug(),
  torch: torch(),
  magnifier: magnifier(),
  clock: clock(),
  camera: camera(),
  bulb: bulb(),
  sprout: sprout(),
  cat: cat(),
  owl: owl(),
  toga: toga(),
  diligent: diligent(),
  ember: ember(),
  stars: stars(),
  rabbit: rabbit(),
  dawn: dawn(),
  pencil: pencil(),
  summit: summit(),
  rocket: rocket(),
  plane: plane(),
  headphone: headphone(),
  gear: gear(),
};

/**
 * Batas gambar tiap bingkai di bidang 120: kiri, atas, kanan, bawah; diukur dari hasil gambarnya.
 * Dipakai untuk memberi jarak, jadi ukur ulang bila gambarnya berubah.
 */
export const FRAME_BOUNDS: Record<FrameId, readonly [number, number, number, number]> = {
  plain: [17, 17, 103, 103],
  peek: [4, 6, 119.3, 118.8],
  rocket: [11.4, 6, 114, 114],
  plane: [5.6, 1.9, 118.9, 107.8],
  headphone: [4.4, 9.1, 115.6, 110],
  gear: [6, 6, 114, 124.6],
  sprout: [0.4, -2.4, 119.3, 109.6],
  cat: [16.5, 8, 115.8, 112],
  owl: [10, 6, 110, 110.8],
  rabbit: [16.5, 0.8, 108.9, 117.6],
  dawn: [2, 2, 118, 109.4],
  pencil: [12.9, 12.9, 104.6, 107],
  magnifier: [14, 13.1, 125.5, 125.5],
  camera: [3, 3, 117, 111],
  diligent: [5.1, 17, 114.9, 119],
  clock: [4.3, 0, 115.8, 116],
  bulb: [7.6, -1, 112.4, 120],
  ember: [8.6, 0.9, 113.6, 115],
  torch: [-4.6, -13.5, 117.9, 112.3],
  hug: [1.5, -5.1, 118.5, 118],
  stars: [9, 6, 111, 111],
  summit: [6, 17, 114, 115],
  toga: [17, 1.6, 103.5, 118.5],
};
const PHOTO = [C - KAWAL_FRAME.photo / 2, C + KAWAL_FRAME.photo / 2] as const;
const boundsOf = (id: FrameId, choice: RingId) =>
  id === 'plain' && choice === 'none' ? ([PHOTO[0], PHOTO[0], PHOTO[1], PHOTO[1]] as const) : FRAME_BOUNDS[id];

export interface FrameReach {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Seberapa jauh bingkai keluar dari kotak avatar selebar `size`. `compact` = foto dikecilkan supaya
 * cincinnya muat di kotak itu.
 */
export function frameReach(id: FrameId, choice: RingId, size: number, compact = false): FrameReach {
  const [left, top, right, bottom] = boundsOf(id, choice);
  const scale = compact ? compactScale(id, choice) : 1;
  const inset = (size * (1 - scale)) / 2;
  const out = (units: number) => Math.max(0, (units * size * scale) / KAWAL_FRAME.photo - inset);
  return { left: out(PHOTO[0] - left), top: out(PHOTO[0] - top), right: out(right - PHOTO[1]), bottom: out(bottom - PHOTO[1]) };
}

/** Tanpa cincin dan hiasan, foto tetap penuh. */
export function compactScale(id: FrameId, choice: RingId): number {
  const { photo, ringWidth } = KAWAL_FRAME;
  return id === 'plain' && choice === 'none' ? 1 : photo / (photo + 2 * ringWidth);
}

/** Muatkan bingkai utuh di kotak `box` dan taruh di tengahnya; fotonya paling besar `maxPhoto`. */
export function fitFrame(id: FrameId, choice: RingId, box: number, maxPhoto: number): { photo: number; left: number; top: number } {
  const [left, top, right, bottom] = boundsOf(id, choice);
  const scale = Math.min(maxPhoto / KAWAL_FRAME.photo, box / Math.max(right - left, bottom - top));
  const place = (from: number, to: number) => box / 2 + (PHOTO[0] - (from + to) / 2) * scale;
  return { photo: KAWAL_FRAME.photo * scale, left: place(left, right), top: place(top, bottom) };
}

const shine = (r: number, w: number) =>
  line(arc(-152, -98, r + w * 0.23), '#FFFFFF', w * 0.23) + line(arc(-86, -81, r + w * 0.23), '#FFFFFF', w * 0.23);

/** Badan cincin dengan tepi luar terang dan tepi dalam gelap. */
const metal = (main: string, light: string, dark: string) => (r: number, w: number) =>
  ring(main, w, r) + ring(light, w * 0.24, r + w * 0.38) + ring(dark, w * 0.21, r - w * 0.4) + shine(r, w);

/** Warna beralih dari atas ke bawah. */
const blend = (id: RingId, colors: string[]) => (r: number, w: number) => {
  const ref = `${id}${r}`.replace('.', '-');
  const stops = colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('');
  return (
    `<defs><linearGradient id="${ref}" gradientUnits="userSpaceOnUse" x1="${C + r * 0.35}" y1="${C - r}" x2="${C - r * 0.35}" y2="${C + r}">${stops}</linearGradient></defs>` +
    ring(`url(#${ref})`, w, r) +
    shine(r, w)
  );
};

function ribbon(r: number, w: number): string {
  const count = Math.round((2 * Math.PI * r) / (w * 1.45));
  const step = 360 / count;
  const stripes = range(0, count - 1, 1).map((i) => `M${xy(i * step, r - w / 2)}L${xy((i + 0.45) * step, r + w / 2)}`).join('');
  return (
    ring('#F7B9C4', w, r) +
    `<path d="${stripes}" stroke="#FFF6F2" stroke-width="${w * 0.43}" fill="none"/>` +
    ring('#DE8798', w * 0.15, r + w * 0.47) +
    ring('#DE8798', w * 0.15, r - w * 0.47)
  );
}

function beads(r: number, w: number): string {
  const colors = ['#F28C6B', '#FFD166', '#6BB7A8', '#7C9FE0', '#C58BD6'];
  // Kelipatan jumlah warna, supaya sambungannya tidak mengulang warna yang sama.
  const count = colors.length * Math.ceil((2 * Math.PI * r) / (w * 1.8) / colors.length);
  const size = Math.min(w * 0.75, (2 * Math.PI * r * 0.44) / count);
  return range(0, count - 1, 1)
    .map((i) => {
      const [x, y] = at((i * 360) / count - 90, r).map((n) => +n.toFixed(1)) as [number, number];
      return dot(x, y, +size.toFixed(1), colors[i % colors.length]!) + dot(+(x - size * 0.3).toFixed(1), +(y - size * 0.32).toFixed(1), +(size * 0.27).toFixed(1), '#FFFFFF');
    })
    .join('');
}

/** Cincin pilihan pengguna, digambar menurut jari-jari dan tebalnya. */
const RING_ART: Record<Exclude<RingId, 'none'>, (r: number, w: number) => string> = {
  gold: metal('#F2B632', '#FFE48A', '#B87A16'),
  silver: metal('#B4C0C8', '#E6EDF1', '#76858F'),
  sunset: blend('sunset', ['#FFB84D', '#F47C5D', '#C9568E']),
  ocean: blend('ocean', ['#58D0C2', '#2F93CF', '#3F63BE']),
  leaf: blend('leaf', ['#B5DB6A', '#4FA765', '#2F7F6B']),
  aurora: blend('aurora', ['#6FE0B5', '#6C8DF0', '#B277E8']),
  sakura: blend('sakura', ['#FFC9D6', '#F08CAB', '#E0709A']),
  night: metal('#33406F', '#8797D6', '#1E274A'),
  ribbon,
  beads,
};

/** Contoh cincin untuk tombol pilihan: lebih tebal supaya coraknya terbaca di ukuran kecil. */
export const ringSwatchSvg = (id: Exclude<RingId, 'none'>) => `<svg viewBox="38 38 44 44">${RING_ART[id](16, 8)}</svg>`;

/** Berkas SVG utuh satu lapisan. */
export function frameSvg(id: FrameId, layer: 'back' | 'front', choice: RingId = 'none', ringWidth = 7): string | null {
  const art = FRAME_ART[id];
  const own = layer === 'front' && choice !== 'none' && !art.ownRing ? RING_ART[choice](RING, ringWidth) : '';
  const body = own + (art[layer] ?? '');
  return body ? `<svg viewBox="${-MARGIN} ${-MARGIN} ${KAWAL_FRAME.box} ${KAWAL_FRAME.box}">${body}</svg>` : null;
}
