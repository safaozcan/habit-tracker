// Ham ekran görüntülerinden mağaza görsellerini üretir:
//   node docs/magaza/olustur.js <ham klasörü> <google-play | app-store> [üst] [alt]
// Ham dosyalar: tr-1.png … tr-5.png ve en-1.png … en-5.png (sıra, metin dosyalarındaki başlıklarla aynı).
// üst, alt: görüntüden kesilecek durum çubuğu ve alt çizgi, görüntünün yüksekliğine oranla.
// Çizimi Microsoft Edge ya da Chrome yapar; yeri farklıysa EDGE değişkeniyle verilir.

/* global __dirname */

const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { promisify } = require('util');
const { PNG } = require('pngjs');

const run = promisify(execFile);
const EDGE = process.env.EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const ROOT = path.join(__dirname, '../..');
const SIZES = { 'google-play': [1080, 1920], 'app-store': [1290, 2796] };
const NAMES = { tr: 'Alışkanlık Takibi', en: 'Habit Tracker' };
const TAGLINES = { tr: 'Hedef, seri, spor ve uyku', en: 'Goals, streaks, gym and sleep' };

const [, , source, store, top = '0.023', bottom = '0.022'] = process.argv;
if (!source || !SIZES[store]) throw new Error('Kullanım: node olustur.js <ham klasörü> <google-play | app-store>');
const out = path.join(__dirname, 'ekranlar', store);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'magaza-'));

/** Başlıklar metin dosyasının sonundaki numaralı listedir. */
const captions = (lang) =>
  [...fs.readFileSync(path.join(__dirname, `${lang}.md`), 'utf8').matchAll(/^\d\. (.+?)\r?$/gm)].map((m) => m[1]);

const page = (width, height, css, body) => `<!doctype html><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}html,body{width:${width}px;height:${height}px;overflow:hidden}
body{background:#0F3D2E;color:#F1F8F4;font-family:"Segoe UI",system-ui,sans-serif}${css}</style>${body}`;

/** Sayfayı çizer. Ekran görüntüleri saydamsız (24 bit) istenir, Google Play simgesi 32 bit. */
async function draw(name, width, height, html, target, colorType = 2) {
  const file = path.join(temp, `${name}.html`);
  const shot = path.join(temp, `${name}.png`);
  fs.writeFileSync(file, html);
  await run(EDGE, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--user-data-dir=${path.join(temp, name)}`,
    `--window-size=${width},${height}`,
    `--screenshot=${shot}`,
    pathToFileURL(file).href,
  ]);
  const image = PNG.sync.read(fs.readFileSync(shot));
  if (image.width !== width || image.height !== height) throw new Error(`${name}: ${image.width}x${image.height}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, PNG.sync.write(image, { colorType, deflateLevel: 9 }));
}

function screenshot(lang, index, caption) {
  const [width, height] = SIZES[store];
  const file = path.resolve(source, `${lang}-${index}.png`);
  const raw = PNG.sync.read(fs.readFileSync(file));
  const margin = Math.round(width * 0.085);
  const shown = width - 2 * margin;
  const scaled = (raw.height / raw.width) * shown;
  const heading = Math.round(width * 0.3);
  // Görüntü sığmazsa altı taşar; sığarsa bütünü görünür.
  const css = `h1{height:${heading}px;padding:0 ${margin}px;display:flex;align-items:center;justify-content:center;
text-align:center;font-size:${Math.round(width * 0.066)}px;line-height:1.15;font-weight:700;text-wrap:balance}
div{margin:0 ${margin}px;height:${Math.round(scaled * (1 - top - bottom))}px;border-radius:${Math.round(width * 0.045)}px;
background:url("${pathToFileURL(file).href}") 0 ${-Math.round(scaled * top)}px / ${shown}px auto no-repeat}`;
  return draw(`${lang}-${index}`, width, height, page(width, height, css, `<h1>${caption}</h1><div></div>`),
    path.join(out, `${lang}-${index}.png`));
}

const iconUrl = pathToFileURL(path.join(ROOT, 'assets/icon.png')).href;
const banner = (lang) =>
  draw(`tanitim-${lang}`, 1024, 500, page(1024, 500,
    `body{display:flex;align-items:center;justify-content:center;gap:48px}img{width:220px;border-radius:48px}
h1{font-size:68px;line-height:1.1;font-weight:700}p{font-size:32px;margin-top:12px;color:#A9DDBF}`,
    `<img src="${iconUrl}"><div><h1>${NAMES[lang]}</h1><p>${TAGLINES[lang]}</p></div>`),
    path.join(out, `tanitim-${lang}.png`));
const icon = () =>
  draw('simge', 512, 512, page(512, 512, 'img{width:512px;display:block}', `<img src="${iconUrl}">`),
    path.join(out, 'simge.png'), 6);

(async () => {
  const jobs = ['tr', 'en'].flatMap((lang) => captions(lang).map((caption, i) => () => screenshot(lang, i + 1, caption)));
  if (store === 'google-play') jobs.push(() => banner('tr'), () => banner('en'), icon);
  // Bilgisayar yorulmasın diye aynı anda en çok üç çizim yapılır.
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
  fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  console.log(`Hazır: ${out}`);
})();
