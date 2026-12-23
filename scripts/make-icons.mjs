// Generates every app icon from build/icon-source.svg (the "A – Speech bubbles" concept from Icons v2).
//   npm run icons
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import png2icons from 'png2icons';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'build', 'icon-source.svg');
// strip the embedded C2PA manifest (large, irrelevant for rendering)
const svg = fs.readFileSync(src, 'utf8').replace(/<metadata>[\s\S]*?<\/metadata>/, '');
const svgBuf = Buffer.from(svg);
fs.writeFileSync(path.join(root, 'public', 'icon.svg'), svg);

const png = (size, pad = 0, bg = { r: 0, g: 0, b: 0, alpha: 0 }) => {
  const inner = Math.round(size * (1 - 2 * pad));
  return sharp(svgBuf, { density: 384 })
    .resize(inner, inner)
    .extend({ top: Math.floor((size - inner) / 2), bottom: Math.ceil((size - inner) / 2), left: Math.floor((size - inner) / 2), right: Math.ceil((size - inner) / 2), background: bg })
    .flatten(bg.alpha ? { background: bg } : false)
    .png()
    .toBuffer();
};

const out = (rel, buf) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, buf);
};

// desktop
const big = await png(1024);
out('build/icon.png', big);
out('build/icon.ico', png2icons.createICO(big, png2icons.BICUBIC2, 0, true, true));
// macOS: Apple's grid leaves ~10 % margin around the artwork
out('build/icon.icns', png2icons.createICNS(await png(1024, 0.09), png2icons.BICUBIC2, 0));
for (const s of [16, 32, 48, 64, 128, 256, 512]) out(`build/icons/${s}x${s}.png`, await png(s));
out('public/icon-256.png', await png(256));
out('public/icon-192.png', await png(192));

// Android launcher icons
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, f] of Object.entries(dens)) {
  const res = `android/app/src/main/res/mipmap-${d}`;
  if (!fs.existsSync(path.join(root, 'android'))) break;
  out(`${res}/ic_launcher.png`, await png(Math.round(48 * f), 0.04));
  out(`${res}/ic_launcher_round.png`, await png(Math.round(48 * f), 0.12));
  // adaptive icon foreground: 108dp canvas, artwork inside the 66dp safe zone
  out(`${res}/ic_launcher_foreground.png`, await png(Math.round(108 * f), 0.2));
}
if (fs.existsSync(path.join(root, 'android'))) {
  out(
    'android/app/src/main/res/values/ic_launcher_background.xml',
    Buffer.from('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#EEF4FB</color>\n</resources>\n'),
  );
  // splash: icon centred on the app background
  for (const dir of fs.readdirSync(path.join(root, 'android/app/src/main/res')).filter((x) => x.startsWith('drawable'))) {
    const p = path.join(root, 'android/app/src/main/res', dir, 'splash.png');
    if (!fs.existsSync(p)) continue;
    const meta = await sharp(p).metadata();
    const s = Math.round(Math.min(meta.width, meta.height) * 0.32);
    const icon = await png(s);
    const bg = { r: 238, g: 241, b: 245, alpha: 1 };
    const buf = await sharp({ create: { width: meta.width, height: meta.height, channels: 4, background: bg } })
      .composite([{ input: icon, gravity: 'center' }])
      .png()
      .toBuffer();
    fs.writeFileSync(p, buf);
  }
}
console.log('icons written');
