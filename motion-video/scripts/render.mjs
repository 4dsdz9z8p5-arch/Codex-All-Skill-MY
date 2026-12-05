// render.mjs — детерминированный покадровый рендер HTML-сцены в видео.
//   node render.mjs scene.html build/silent.mp4 [--draft] [--workers N] [--fps N]
// Каждый кадр: window.__seek(t) -> скриншот PNG -> ffmpeg. Реальное время не участвует => ни одного пропуска кадра.
// --draft    : 30 fps и половинное разрешение (быстрый черновик для проверки тайминга)
// --workers N: параллельный рендер N браузерными вкладками (по умолчанию: половина ядер, максимум 6)
// Побочные файлы: <out>.cues.json (звуковые события), <out>.layout.json (предупреждения по безопасным зонам)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
// Playwright ищется рядом со скриптом, затем в текущей папке проекта, затем глобально (NODE_PATH)
let chromium;
for (const base of [import.meta.url, path.join(process.cwd(), 'x.js')]) {
  try { ({ chromium } = createRequire(base)('playwright')); break; } catch { }
}
if (!chromium) { console.error('Playwright не найден: выполни `npm install playwright && npx playwright install chromium` в папке проекта'); process.exit(1); }

const args = process.argv.slice(2);
const VALUED = new Set(['--workers', '--fps']);           // флаги со значением; остальные — булевы
const flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : (VALUED.has(n) ? args[i + 1] : true); };
const pos = args.filter((a, i) => !a.startsWith('--') && !VALUED.has(args[i - 1]));
const html = path.resolve(pos[0] || 'scene.html');
const out = pos[1] || 'build/silent.mp4';
const draft = !!flag('--draft', false);
const workers = Math.max(1, +flag('--workers', Math.min(6, Math.max(1, Math.floor(os.cpus().length / 2)))));
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });

const launch = () => chromium.launch({ args: ['--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'] });
async function openPage(browser, meta) {
  const page = await browser.newPage({ viewport: { width: meta?.width || 1080, height: meta?.height || 1920 }, deviceScaleFactor: draft ? 0.5 : 1 });
  page.on('pageerror', e => { console.error('[ошибка сцены]', e.message); process.exitCode = 1; });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[сцена]', m.text()); });
  await page.goto('file://' + html);
  await page.evaluate(async () => { await document.fonts.ready; });
  return page;
}

// ---- метаданные, звуковые события, проверка раскладки ----
const browser0 = await launch();
const probe = await openPage(browser0);
const meta = await probe.evaluate(() => window.__meta());
if (flag('--fps')) meta.fps = +flag('--fps');
if (draft) meta.fps = Math.min(meta.fps, 30);
await probe.setViewportSize({ width: meta.width, height: meta.height });
const cues = await probe.evaluate(() => window.__cues());
const base = out.replace(/\.mp4$/, '');
fs.writeFileSync(base + '.cues.json', JSON.stringify({ duration: meta.duration, bpm: meta.bpm || 0, cues }, null, 1));

// безопасные зоны 9:16 (Reels/Shorts/TikTok): сверху 220, снизу 380, по бокам 70 (пропорционально для других форматов)
const safe = meta.safe || { top: Math.round(meta.height * .115), bottom: Math.round(meta.height * .198), side: Math.round(meta.width * .065) };
const layout = [];
for (let t = 0; t < meta.duration; t += 0.25) {
  const issues = await probe.evaluate(([t, safe]) => {
    window.__seek(t);
    const W = innerWidth, H = innerHeight, res = [];
    const vis = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return 0; o *= +cs.opacity; } return o; };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set(), big = [];
    // «блок» текста = ближайший предок, который не inline (буквы одного слова — один блок)
    const blockOf = el => { let e = el; while (e.parentElement && /^inline/.test(getComputedStyle(e).display)) e = e.parentElement; return e; };
    while (walker.nextNode()) {
      const n = walker.currentNode, el = n.parentElement;
      if (!el || !n.textContent.trim() || seen.has(el) || el.closest('[data-qa-ignore]')) continue;
      seen.add(el);
      if (vis(el) < .5) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (r.left < 0 || r.right > W) res.push({ t, text: n.textContent.trim().slice(0, 30), problem: 'обрезан по краю кадра' });
      else if (fs >= 40 && (r.top < safe.top || r.bottom > H - safe.bottom || r.left < safe.side || r.right > W - safe.side))
        res.push({ t, text: n.textContent.trim().slice(0, 30), problem: 'крупный текст вне безопасной зоны' });
      if (fs >= 40) big.push({ r, b: blockOf(el), text: n.textContent.trim().slice(0, 30) });
    }
    // наложение крупных текстов из разных блоков
    for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
      const A = big[i], B = big[j];
      if (A.b === B.b || A.b.contains(B.b) || B.b.contains(A.b)) continue;
      const w = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left), h = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
      const small = Math.min(A.r.width * A.r.height, B.r.width * B.r.height);
      if (w > 0 && h > 0 && w * h > small * .15) res.push({ t, text: A.text + ' × ' + B.text, problem: 'тексты накладываются друг на друга' });
    }
    return res;
  }, [t, safe]);
  layout.push(...issues);
}
// оставляем только устойчивые проблемы (≥ 2 проверки подряд = ≥ 0.5 с), чтобы не ловить кадры переходов
const byKey = new Map();
for (const i of layout) { const k = i.text + '|' + i.problem; (byKey.get(k) || byKey.set(k, []).get(k)).push(i.t); }
const uniq = [];
for (const [k, ts] of byKey) {
  const s = [...new Set(ts)].sort((a, b) => a - b);
  const hit = s.findIndex((x, n) => n > 0 && Math.abs(x - s[n - 1] - 0.25) < 1e-6);
  if (hit > 0) { const [text, problem] = k.split('|'); uniq.push({ t: s[hit - 1], text, problem }); }
}
fs.writeFileSync(base + '.layout.json', JSON.stringify(uniq, null, 1));
await browser0.close();

// ---- параллельный рендер отрезков ----
const N = Math.round(meta.duration * meta.fps);
const chunk = Math.ceil(N / workers);
const encArgs = ['-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'slow', '-crf', draft ? '23' : '14', '-pix_fmt', 'yuv420p',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
const t0 = Date.now(); let done = 0;

async function renderRange(w, a, b) {
  const seg = `${base}.part${w}.mp4`;
  const browser = await launch();
  const page = await openPage(browser, meta);
  await page.evaluate(() => window.__seek(0)); await page.waitForTimeout(200);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(meta.fps), '-c:v', 'png', '-i', '-', ...encArgs, seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = a; i < b; i++) {
    await page.evaluate(t => window.__seek(t), i / meta.fps);
    const buf = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (++done % 30 === 0) process.stdout.write(`\rкадры ${done}/${N}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close();
  return seg;
}
const ranges = []; for (let w = 0; w < workers; w++) { const a = w * chunk, b = Math.min(N, a + chunk); if (a < b) ranges.push([w, a, b]); }
const segs = await Promise.all(ranges.map(([w, a, b]) => renderRange(w, a, b)));

// ---- склейка отрезков без перекодирования ----
const list = base + '.parts.txt';
fs.writeFileSync(list, segs.map(s => `file '${path.resolve(s)}'`).join('\n'));
await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' })
  .on('close', c => c === 0 ? res() : rej(new Error('ffmpeg concat ' + c))));
segs.forEach(s => fs.unlinkSync(s)); fs.unlinkSync(list);

console.log(`\nготово: ${out} — ${N} кадров, ${meta.width * (draft ? .5 : 1)}×${meta.height * (draft ? .5 : 1)}, ${meta.fps} fps, ${workers} воркер(ов), ${((Date.now() - t0) / 1000).toFixed(1)} c`);
console.log(`звуковых событий: ${cues.length}; предупреждений раскладки: ${uniq.length}` + (uniq.length ? ' (см. ' + base + '.layout.json)' : ''));
