// snap.mjs — снимок HTML-композиции в картинку (обложки, посты, превью, OG-картинки, вставки для видео).
//   node snap.mjs poster.html out.png [--w 1080 --h 1350] [--scale 2] [--selector "#card"] [--transparent] [--quality 92]
// Формат по расширению: .png / .jpg / .webp (webp — через ffmpeg). --selector снимает только элемент.
// --transparent: прозрачный фон (PNG/WebP) — для стикеров и вставок поверх видео.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

let chromium;
for (const base of [import.meta.url, path.join(process.cwd(), 'x.js')]) { try { ({ chromium } = createRequire(base)('playwright')); break; } catch { } }
if (!chromium) { console.error('Playwright не найден: npm install playwright && npx playwright install chromium'); process.exit(1); }

const a = process.argv.slice(2), VAL = new Set(['--w', '--h', '--scale', '--selector', '--quality']);
const opt = n => { const i = a.indexOf(n); return i < 0 ? undefined : (VAL.has(n) ? a[i + 1] : true); };
const [src, out] = a.filter((x, i) => !x.startsWith('--') && !VAL.has(a[i - 1]));
if (!src || !out) { console.error('использование: node snap.mjs page.html out.png [--w --h --scale --selector --transparent]'); process.exit(2); }
const ext = path.extname(out).toLowerCase();
const scale = +(opt('--scale') || 2), transparent = !!opt('--transparent');

const browser = await chromium.launch({ args: ['--force-color-profile=srgb', '--font-render-hinting=none'] });
const page = await browser.newPage({ viewport: { width: +(opt('--w') || 1080), height: +(opt('--h') || 1350) }, deviceScaleFactor: scale });
page.on('pageerror', e => { console.error('[ошибка страницы]', e.message); process.exitCode = 1; });
await page.goto(/^https?:/.test(src) ? src : 'file://' + path.resolve(src), { waitUntil: 'networkidle' });
await page.evaluate(async () => { await document.fonts.ready; if (window.__seek) window.__seek(window.__snapTime || 0); });
await page.waitForTimeout(150);
if (transparent) await page.addStyleTag({ content: 'html,body{background:transparent!important}' });

// автопроверка композиции: текст за краем и наложение текстов из разных блоков
const warn = await page.evaluate(() => {
  const W = innerWidth, H = innerHeight, res = [], big = [];
  const blockOf = el => { let e = el; while (e.parentElement && /^inline/.test(getComputedStyle(e).display)) e = e.parentElement; return e; };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const seen = new Set();
  while (tw.nextNode()) {
    const n = tw.currentNode, el = n.parentElement;
    if (!el || !n.textContent.trim() || seen.has(el) || el.closest('[data-qa-ignore],svg')) continue; seen.add(el);
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect();
    if (r.width < 2) continue;
    const txt = n.textContent.trim().slice(0, 30);
    if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) res.push(`«${txt}» выходит за край`);
    big.push({ r, b: blockOf(el), txt });
  }
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
    const A = big[i], B = big[j]; if (A.b === B.b || A.b.contains(B.b) || B.b.contains(A.b)) continue;
    const w = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left), h = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
    if (w > 2 && h > 2 && w * h > Math.min(A.r.width * A.r.height, B.r.width * B.r.height) * .1) res.push(`«${A.txt}» налезает на «${B.txt}»`);
  }
  return res;
});
warn.forEach(w => console.log('  ✗', w));

const shotOpts = { type: ext === '.jpg' || ext === '.jpeg' ? 'jpeg' : 'png', omitBackground: transparent };
if (shotOpts.type === 'jpeg') shotOpts.quality = +(opt('--quality') || 92);
const target = opt('--selector') ? page.locator(opt('--selector')).first() : page;
const tmp = ext === '.webp' ? out + '.tmp.png' : out;
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
await target.screenshot({ ...shotOpts, path: tmp, ...(opt('--selector') ? {} : { fullPage: false }) });
await browser.close();
if (ext === '.webp') {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-c:v', 'libwebp', '-quality', String(opt('--quality') || 90), '-lossless', transparent ? '1' : '0', out], { stdio: 'inherit' });
  fs.unlinkSync(tmp); if (r.status) process.exit(r.status);
}
const st = fs.statSync(out);
console.log(`готово: ${out} (${(st.size / 1024).toFixed(0)} КБ, масштаб ${scale}×)`);
