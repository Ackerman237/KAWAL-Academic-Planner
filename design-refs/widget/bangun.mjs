// Menyusun contoh-widget.html dari gambar dan warna asli app: node --experimental-strip-types design-refs/widget/bangun.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const load = (file) => import(pathToFileURL(join(root, 'src', file)).href);
const { fitFrame, frameSvg } = await load('theme/frameArt.ts');
const { kayoSvg } = await load('theme/kayoArt.ts');
const { flameIconSvg } = await load('theme/flameArt.ts');
const { KAWAL_PALETTES, KAWAL_SPOT } = await load('theme/tokens.ts');
const { resources } = await load('i18n/index.ts');

const RING = 'gold';
const frames = Object.fromEntries(
  ['cat', 'peek', 'hug', 'rabbit', 'headphone', 'stars', 'toga', 'plain', 'owl'].map((id) => [
    id,
    {
      name: resources.id.translation.frames.name[id],
      ...fitFrame(id, RING, 100, 100),
      back: frameSvg(id, 'back', RING) ?? '',
      front: frameSvg(id, 'front', RING) ?? '',
    },
  ])
);
const palettes = Object.fromEntries(
  Object.entries(KAWAL_PALETTES).map(([id, { light, dark }]) => [id, { light, dark, spot: KAWAL_SPOT[id] }])
);
const art = {
  calm: kayoSvg({ mood: 'calm', frame: 'bust' }),
  happy: kayoSvg({ mood: 'happy', frame: 'bust' }),
  flame: flameIconSvg('orange'),
};

function font(name) {
  const base = join(root, 'node_modules/@expo-google-fonts');
  const file = readdirSync(base, { recursive: true }).find((f) => f.endsWith(`${name}.ttf`));
  if (!file) throw new Error(`font ${name} tidak ada`);
  return `data:font/ttf;base64,${readFileSync(join(base, file)).toString('base64')}`;
}
const face = (family, weight, name) => `@font-face{font-family:${family};font-weight:${weight};src:url(${font(name)})}`;
const fonts = [face('Poppins', 600, 'Poppins_600SemiBold'), face('DM', 400, 'DMSans_400Regular'), face('DM', 600, 'DMSans_600SemiBold')].join('');

const html = readFileSync(join(here, 'contoh.src.html'), 'utf8')
  .replace('/*FONTS*/', () => fonts)
  .replace('/*DATA*/', () => `const FRAMES=${JSON.stringify(frames)},PALETTES=${JSON.stringify(palettes)},ART=${JSON.stringify(art)};`);
writeFileSync(join(here, 'contoh-widget.html'), html);
console.log('contoh-widget.html', Math.round(html.length / 1024), 'KB');
