// site_check.mjs — проверка сайта как это сделал бы внимательный QA-дизайнер.
//   node site_check.mjs site/index.html [out_dir=site-check]      (или URL: http://localhost:3000)
// Для трёх экранов (телефон 390, планшет 768, десктоп 1440): прокрутка всей страницы (запуск анимаций появления),
// скриншоты первого экрана и всей страницы, проверки. Затем отдельный прогон с prefers-reduced-motion.
// Итог: <out>/report.md + report.json + PNG; код выхода 1, если есть ошибки (✗). Предупреждения (~) не валят.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

let chromium;
for (const base of [import.meta.url, path.join(process.cwd(), 'x.js')]) { try { ({ chromium } = createRequire(base)('playwright')); break; } catch { } }
if (!chromium) { console.error('Playwright не найден: npm install playwright && npx playwright install chromium'); process.exit(1); }

const [src = 'index.html', outDir = 'site-check'] = process.argv.slice(2);
const url = /^https?:/.test(src) ? src : 'file://' + path.resolve(src);
fs.mkdirSync(outDir, { recursive: true });
const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'tablet', width: 768, height: 1024, isMobile: true, hasTouch: true },
  { name: 'desktop', width: 1440, height: 900 },
];
const browser = await chromium.launch();
const report = { url, viewports: {}, page: {}, errors: [], warnings: [] };
const E = (m) => report.errors.push(m), W = (m) => report.warnings.push(m);

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = innerHeight * .45;   // шаг меньше экрана: каждый блок гарантированно попадает в окно
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await new Promise(r => setTimeout(r, 120)); }
    await new Promise(r => setTimeout(r, 1600)); scrollTo({ top: 0, behavior: 'instant' }); await new Promise(r => setTimeout(r, 400));
  });
}

// все проверки, которые выполняются внутри страницы
const inPage = () => {
  const W = document.documentElement.clientWidth, res = { overflowX: [], tapSmall: [], tinyText: [], lowContrast: [], overlap: [], hiddenReveal: 0, brokenImg: [] };
  const vis = el => el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }) && el.getClientRects().length > 0 : el.offsetParent !== null;
  const clipped = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'hidden' || o === 'clip' || o === 'auto' || o === 'scroll') return true; } return false; };
  const label = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '')) + ` «${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30)}»`;
  // горизонтальный скролл и виновники
  res.docOverflow = document.documentElement.scrollWidth - W;
  if (res.docOverflow > 1) document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.right > W + 1 && !clipped(el) && vis(el) && res.overflowX.length < 8) res.overflowX.push(label(el) + ` правый край ${Math.round(r.right)} > ${W}`); });
  // зоны нажатия (на мобильном) и мелкий текст
  document.querySelectorAll('a,button,summary,label,input,select,textarea').forEach(el => {
    if (!vis(el)) return; const r = el.getBoundingClientRect(); if (!r.width) return;
    if (matchMedia('(pointer:coarse)').matches && (r.width < 40 || r.height < 40) && !el.closest('p,li,footer') && res.tapSmall.length < 10) res.tapSmall.push(label(el) + ` ${Math.round(r.width)}×${Math.round(r.height)}`);
  });
  // контраст и мелкий текст
  const rgb = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  // фон под текстом = первый непрозрачный слой в стопке элементов в центре текста (картинка/SVG/градиент под текстом => не оцениваем)
  const bgOf = (el, rect) => {
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return undefined;
    for (const e of document.elementsFromPoint(x, y)) {
      if (e.closest('svg') || e.tagName === 'IMG' || e.tagName === 'CANVAS' || e.tagName === 'VIDEO') return null;
      const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none') return null;
      const c = rgb(cs.backgroundColor); if (c && c.a >= .85) return c;
    }
    return { r: 255, g: 255, b: 255 };
  };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), seen = new Set(), texts = [];
  while (tw.nextNode()) {
    const el = tw.currentNode.parentElement; if (!el || seen.has(el) || !tw.currentNode.textContent.trim() || el.closest('svg,[aria-hidden=true]')) continue; seen.add(el);
    if (!vis(el)) continue; const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
    if (fs < 12 && res.tinyText.length < 8) res.tinyText.push(label(el) + ` ${fs}px`);
    el.scrollIntoView({ block: 'center', behavior: 'instant' }); const fg = rgb(cs.color), bg = bgOf(el, el.getBoundingClientRect());
    if (fg && bg && !/text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '')) {
      const L1 = lum(fg), L2 = lum(bg), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
      const large = fs >= 24 || (fs >= 18.6 && +cs.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5) && res.lowContrast.length < 10) res.lowContrast.push(label(el) + ` контраст ${ratio.toFixed(2)} (нужно ≥ ${large ? 3 : 4.5})`);
    }
    if (fs >= 16) { let b = el; while (b.parentElement && /^inline/.test(getComputedStyle(b).display)) b = b.parentElement; texts.push({ node: tw.currentNode, b, lab: label(el) }); }
  }
  // геометрия — отдельным проходом при одной позиции прокрутки (чтобы замеры не смешивались)
  scrollTo({ top: 0, behavior: 'instant' });
  texts.forEach(T => { const range = document.createRange(); range.selectNodeContents(T.node); const r = range.getBoundingClientRect(); T.r = { l: r.left, t: r.top + scrollY, rr: r.right, bb: r.bottom + scrollY, w: r.width }; });
  for (let i = texts.length - 1; i >= 0; i--) if (texts[i].r.w <= 2) texts.splice(i, 1);
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const A = texts[i], B = texts[j]; if (A.b === B.b || A.b.contains(B.b) || B.b.contains(A.b)) continue;
    const w = Math.min(A.r.rr, B.r.rr) - Math.max(A.r.l, B.r.l), h = Math.min(A.r.bb, B.r.bb) - Math.max(A.r.t, B.r.t);
    if (w > 4 && h > 4 && res.overlap.length < 6) res.overlap.push(`${A.lab} × ${B.lab}`);
  }
  res.hiddenReveal = [...document.querySelectorAll('[data-reveal]')].filter(el => +getComputedStyle(el).opacity < .5).length;
  document.querySelectorAll('img').forEach(img => { if (img.complete && img.naturalWidth === 0) res.brokenImg.push(img.getAttribute('src')); });
  res.height = document.documentElement.scrollHeight;
  return res;
};

// проверки структуры, доступности и SEO (один раз)
const pageAudit = () => {
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const hs = qa('h1,h2,h3,h4,h5,h6').map(h => +h.tagName[1]); const skips = [];
  hs.forEach((l, i) => { if (i && l > hs[i - 1] + 1) skips.push(`h${hs[i - 1]} → h${l}`); });
  return {
    title: document.title, titleLen: document.title.length, description: q('meta[name=description]')?.content || '',
    lang: document.documentElement.lang, viewport: !!q('meta[name=viewport]'), ogTitle: !!q('meta[property="og:title"]'), ogImage: !!q('meta[property="og:image"]'),
    favicon: !!q('link[rel~=icon]'), h1: qa('h1').length, headingSkips: skips,
    imgNoAlt: qa('img:not([alt])').map(i => i.src.slice(-40)), linksNoName: qa('a').filter(a => !(a.innerText.trim() || a.getAttribute('aria-label') || a.querySelector('img[alt]'))).length,
    buttonsNoName: qa('button').filter(b => !(b.innerText.trim() || b.getAttribute('aria-label'))).length,
    emptyHref: qa('a[href="#"]').length, domNodes: document.getElementsByTagName('*').length, skipLink: !!q('a[href="#main"],a.skip'),
  };
};

for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const cons = [], failed = []; let bytes = 0;
  page.on('console', m => { if (m.type() === 'error') cons.push(m.text()); });
  page.on('pageerror', e => cons.push('JS: ' + e.message));
  page.on('requestfailed', r => failed.push(r.url().slice(0, 80) + ' — ' + r.failure()?.errorText));
  page.on('response', async r => { try { bytes += (await r.body()).length; } catch { } });
  await page.goto(url, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1800);   // дать отыграть анимациям первого экрана
  await page.screenshot({ path: path.join(outDir, `${vp.name}-first-screen.png`) });
  await scrollThrough(page);
  if (process.env.DEBUG) console.log(vp.name, 'скрыто после прокрутки:', await page.evaluate(() => [...document.querySelectorAll('[data-reveal]:not(.in)')].map(e => e.textContent.trim().slice(0, 20))));
  const r = await page.evaluate(inPage);
  await page.screenshot({ path: path.join(outDir, `${vp.name}-full.png`), fullPage: true });
  r.console = cons; r.failedRequests = failed; r.kb = Math.round(bytes / 1024);
  report.viewports[vp.name] = r;
  const tag = `[${vp.name} ${vp.width}px]`;
  cons.forEach(c => E(`${tag} ошибка консоли: ${c}`)); failed.forEach(f => E(`${tag} не загрузилось: ${f}`));
  if (r.docOverflow > 1) E(`${tag} горизонтальный скролл на ${r.docOverflow}px: ${r.overflowX.join('; ') || 'виновник внутри обрезающего контейнера'}`);
  r.overlap.forEach(o => E(`${tag} наложение текста: ${o}`));
  if (r.hiddenReveal) E(`${tag} ${r.hiddenReveal} блок(ов) data-reveal так и не появились после прокрутки`);
  r.brokenImg.forEach(b => E(`${tag} битая картинка: ${b}`));
  r.lowContrast.forEach(c => W(`${tag} низкий контраст: ${c}`));
  r.tapSmall.forEach(t => W(`${tag} маленькая зона нажатия (< 40px): ${t}`));
  r.tinyText.forEach(t => W(`${tag} мелкий текст: ${t}`));
  if (vp.name === 'desktop') report.page = await page.evaluate(pageAudit);
  await ctx.close();
}
// режим без анимаций: всё должно быть видно сразу, без прокрутки-триггеров
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage(); await page.goto(url, { waitUntil: 'networkidle' });
  const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter(el => +getComputedStyle(el).opacity < .5).length);
  if (hidden) E(`[reduced-motion] ${hidden} блок(ов) скрыты при отключённых анимациях — контент недоступен части пользователей`);
  await ctx.close();
}
await browser.close();

const p = report.page;
if (!p.title || p.titleLen > 65) W(`title: «${p.title}» (${p.titleLen} симв., оптимально 30–60)`);
if (!p.description) E('нет meta description'); else if (p.description.length > 170) W(`description длиннее 160 символов (${p.description.length})`);
if (!p.lang) E('нет атрибута lang у <html>'); if (!p.viewport) E('нет meta viewport');
if (p.h1 !== 1) E(`h1 на странице: ${p.h1} (нужен ровно один)`);
p.headingSkips.forEach(s => W(`пропуск уровня заголовка: ${s}`));
if (p.imgNoAlt.length) E(`картинки без alt: ${p.imgNoAlt.join(', ')}`);
if (p.linksNoName) E(`ссылок без текста/aria-label: ${p.linksNoName}`); if (p.buttonsNoName) E(`кнопок без текста/aria-label: ${p.buttonsNoName}`);
if (!p.ogTitle || !p.ogImage) W('нет og:title / og:image — превью в мессенджерах будет пустым');
if (!p.favicon) W('нет favicon'); if (!p.skipLink) W('нет ссылки «к содержимому» для клавиатуры');
if (p.emptyHref) W(`ссылок-заглушек href="#": ${p.emptyHref} (заменить на реальные адреса перед публикацией)`);
if (p.domNodes > 1500) W(`DOM-узлов ${p.domNodes} (> 1500 — тяжеловато)`);
const kb = report.viewports.desktop?.kb; if (kb > 1500) W(`вес страницы ${kb} КБ (> 1.5 МБ)`);

const md = [`# Проверка сайта`, `Источник: ${url}`, '',
  '| Экран | Высота страницы | Вес | Ошибки консоли |', '|---|---|---|---|',
  ...Object.entries(report.viewports).map(([k, v]) => `| ${k} | ${v.height}px | ${v.kb} КБ | ${v.console.length} |`), '',
  `## Ошибки (${report.errors.length})`, ...(report.errors.length ? report.errors.map(e => '- ✗ ' + e) : ['- нет']), '',
  `## Предупреждения (${report.warnings.length})`, ...(report.warnings.length ? report.warnings.map(e => '- ~ ' + e) : ['- нет']), '',
  '## Скриншоты', ...VIEWPORTS.flatMap(v => [`- ${v.name}-first-screen.png`, `- ${v.name}-full.png`])].join('\n');
fs.writeFileSync(path.join(outDir, 'report.md'), md);
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 1));
console.log(`— проверка сайта — ошибок: ${report.errors.length}, предупреждений: ${report.warnings.length}`);
report.errors.forEach(e => console.log('  ✗ ' + e)); report.warnings.slice(0, 15).forEach(w => console.log('  ~ ' + w));
if (report.warnings.length > 15) console.log(`  … ещё ${report.warnings.length - 15} в ${outDir}/report.md`);
console.log(`отчёт и скриншоты: ${outDir}/`);
process.exit(report.errors.length ? 1 : 0);
