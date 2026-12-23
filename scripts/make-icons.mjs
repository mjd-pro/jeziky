// Generates every app icon from the otter icon (build/otter-master.png, a copy of
// "Otter Jezik Icon Set/otter-language-master.png" – the artwork is used as provided, never redrawn).
//   npm run icons
// The logo PNGs in public/ come from Logo.pdf (scripts/make-logo.py).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import png2icons from 'png2icons';

const root = path.resolve(import.meta.dirname, '..');
const master = path.join(root, 'build', 'otter-master.png');
// the rounded square without the transparent margin, for places that add their own margin or mask
const square = await sharp(master).trim().toBuffer();
// icon backdrop colours (top left → bottom right), for the Android adaptive background
const BG_FROM = '#41bbfb';
const BG_TO = '#52c5b4';

const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
/** size×size PNG; `pad` is the margin on each side as a share of size; `src` the master or the trimmed square. */
const png = async (size, pad = 0, src = master, bg = transparent) => {
  const inner = Math.round(size * (1 - 2 * pad));
  const a = Math.floor((size - inner) / 2), b = Math.ceil((size - inner) / 2);
  return sharp(src)
    .resize(inner, inner, { fit: 'contain', background: transparent, kernel: 'lanczos3' })
    .extend({ top: a, bottom: b, left: a, right: b, background: bg })
    .png()
    .toBuffer();
};

const out = (rel, buf) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, buf);
};

// desktop and web: the master already has its margin
const big = await png(1024);
out('build/icon.png', big);
out('build/icon.ico', png2icons.createICO(big, png2icons.BICUBIC2, 0, true, true));
out('build/icon.icns', png2icons.createICNS(big, png2icons.BICUBIC2, 0));
for (const s of [16, 32, 48, 64, 128, 256, 512]) out(`build/icons/${s}x${s}.png`, await png(s));
out('public/icon-256.png', await png(256));
out('public/icon-192.png', await png(192));
out('public/icon-32.png', await png(32));

// Android launcher icons
const res = 'android/app/src/main/res';
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, f] of Object.entries(dens)) {
  out(`${res}/mipmap-${d}/ic_launcher.png`, await png(Math.round(48 * f)));
  out(`${res}/mipmap-${d}/ic_launcher_round.png`, await png(Math.round(48 * f), 0.02, square));
  // adaptive foreground: 108dp canvas; the launcher shows the middle 72dp, so the square fills ~70 %
  out(`${res}/mipmap-${d}/ic_launcher_foreground.png`, await png(Math.round(108 * f), 0.15, square));
}
out(
  `${res}/drawable/ic_launcher_bg.xml`,
  Buffer.from(
    `<?xml version="1.0" encoding="utf-8"?>\n<!-- the otter icon's own backdrop, behind the adaptive foreground -->\n<shape xmlns:android="http://schemas.android.com/apk/res/android">\n    <gradient android:angle="315" android:startColor="${BG_FROM}" android:endColor="${BG_TO}" />\n</shape>\n`,
  ),
);
for (const f of ['ic_launcher', 'ic_launcher_round'])
  out(
    `${res}/mipmap-anydpi-v26/${f}.xml`,
    Buffer.from(
      '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@drawable/ic_launcher_bg"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n',
    ),
  );

// splash: the icon centred on the app background
for (const dir of fs.readdirSync(path.join(root, res)).filter((x) => x.startsWith('drawable'))) {
  const p = path.join(root, res, dir, 'splash.png');
  if (!fs.existsSync(p)) continue;
  const meta = await sharp(p).metadata();
  const icon = await png(Math.round(Math.min(meta.width, meta.height) * 0.36));
  const buf = await sharp({ create: { width: meta.width, height: meta.height, channels: 4, background: { r: 238, g: 241, b: 245, alpha: 1 } } })
    .composite([{ input: icon, gravity: 'center' }])
    .png()
    .toBuffer();
  fs.writeFileSync(p, buf);
}
console.log('icons written');
