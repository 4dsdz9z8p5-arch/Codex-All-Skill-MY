/* motion.js — детерминированный движок таймлайна: кадр = чистая функция времени t */
(() => {
  const PI = Math.PI;
  const E = {
    linear: t => t,
    inQuad: t => t * t,
    outQuad: t => 1 - (1 - t) * (1 - t),
    inCubic: t => t * t * t,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    outQuart: t => 1 - Math.pow(1 - t, 4),
    outQuint: t => 1 - Math.pow(1 - t, 5),
    inOutQuint: t => t < .5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2,
    outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
    inOutExpo: t => t === 0 ? 0 : t === 1 ? 1 : t < .5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
    outBack: t => { const s = 1.70158; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
    inBack: t => { const s = 1.70158; return (s + 1) * t * t * t - s * t * t; },
    outElastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * PI / 3)) + 1,
    // пружина: d — затухание, f — число колебаний за длительность
    spring: (d = 7, f = 1.6) => t => t >= 1 ? 1 : 1 - Math.exp(-d * t) * Math.cos(f * 2 * PI * t),
    // произвольная cubic-bezier, как в CSS / After Effects
    bezier: (x1, y1, x2, y2) => t => {
      let u = t;
      for (let i = 0; i < 8; i++) {
        const x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3 - t;
        const dx = 3 * (1 - u) ** 2 * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
        if (Math.abs(dx) < 1e-6) break;
        u = Math.min(1, Math.max(0, u - x / dx));
      }
      return 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3;
    },
  };
  E.smooth = E.bezier(.22, 1, .36, 1);   // «продуктовая» кривая: быстрый старт, длинный мягкий хвост
  E.snap = E.bezier(.7, 0, .2, 1);       // резкий in-out для переходов
  E.pop = E.spring(6, 1.3);              // появление с одним перелётом

  const lerp = (a, b, p) => a + (b - a) * p;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const DEF = { x: 0, y: 0, z: 0, scale: 1, sx: 1, sy: 1, rot: 0, rx: 0, ry: 0, skx: 0, o: 1, blur: 0, bright: 1 };

  const tracks = new Map();   // el -> {prop -> [tweens]}
  const fns = [];             // произвольные функции прогресса (счётчики, текст, пути)
  const cues = [];            // звуковые события для микса
  const mbEls = new Map();    // el -> сила моушн-блюра
  let svgDefs = null, filterId = 0;
  const meta = { width: 1080, height: 1920, fps: 60, duration: 5 };

  const $ = s => typeof s === 'string' ? document.querySelector(s) : s;
  const $$ = s => typeof s === 'string' ? [...document.querySelectorAll(s)]
    : Array.isArray(s) ? s.flatMap(x => typeof x === 'string' ? [...document.querySelectorAll(x)] : [x]) : [s];

  function addTween(el, prop, from, to, start, dur, ease) {
    if (!tracks.has(el)) tracks.set(el, {});
    const t = tracks.get(el);
    (t[prop] ||= []).push({ from, to, start, dur, ease });
    t[prop].sort((a, b) => a.start - b.start);
  }
  function valueAt(list, t) {
    let cur = null;
    for (const tw of list) { if (tw.start <= t) cur = tw; else break; }
    if (!cur) return list[0].from;
    const p = cur.dur <= 0 ? 1 : clamp((t - cur.start) / cur.dur);
    return lerp(cur.from, cur.to, cur.ease(p));
  }
  function stateAt(el, t) {
    const s = { ...DEF }, tr = tracks.get(el) || {};
    for (const k in tr) s[k] = valueAt(tr[k], t);
    return s;
  }
  function ensureFilter(el) {
    const NS = 'http://www.w3.org/2000/svg';
    if (!svgDefs) {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute';
      svgDefs = document.createElementNS(NS, 'defs'); svg.appendChild(svgDefs); document.body.appendChild(svg);
    }
    if (!el.__mb) {
      const id = 'mb' + (filterId++), f = document.createElementNS(NS, 'filter');
      f.setAttribute('id', id); f.setAttribute('x', '-50%'); f.setAttribute('y', '-50%');
      f.setAttribute('width', '200%'); f.setAttribute('height', '200%');
      const g = document.createElementNS(NS, 'feGaussianBlur'); f.appendChild(g); svgDefs.appendChild(f);
      el.__mb = { id, g };
    }
    return el.__mb;
  }
  function apply(el, t) {
    const s = stateAt(el, t);
    el.style.transform = `translate3d(${s.x}px,${s.y}px,${s.z}px) rotateX(${s.rx}deg) rotateY(${s.ry}deg) rotate(${s.rot}deg) skewX(${s.skx}deg) scale(${s.scale * s.sx},${s.scale * s.sy})`;
    el.style.opacity = s.o;
    if (el.__baseFilter === undefined) {   // сохраняем фильтр из CSS (например blur у фоновых пятен)
      const f = getComputedStyle(el).filter; el.__baseFilter = f && f !== 'none' ? f + ' ' : '';
    }
    let filter = el.__baseFilter;
    if (s.blur > 0.01) filter += `blur(${s.blur}px) `;
    if (s.bright !== 1) filter += `brightness(${s.bright}) `;
    if (mbEls.has(el)) {   // направленный моушн-блюр, пропорциональный скорости
      const k = mbEls.get(el), p = stateAt(el, t - 1 / meta.fps);
      const bx = Math.min(60, Math.abs(s.x - p.x) * k), by = Math.min(60, Math.abs(s.y - p.y) * k);
      if (bx + by > 0.3) {
        const m = ensureFilter(el);
        m.g.setAttribute('stdDeviation', `${bx.toFixed(2)} ${by.toFixed(2)}`);
        filter += `url(#${m.id})`;
      }
    }
    el.style.filter = filter.trim() || 'none';
  }

  // детерминированный ГПСЧ (mulberry32): одинаковый рендер при каждом запуске
  let seed = 1337;
  const rand = (a = 0, b = 1) => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return a + (b - a) * (((t ^ t >>> 14) >>> 0) / 4294967296);
  };
  const FORMATS = { '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] };

  const M = {
    E, lerp, clamp, $, $$, meta, rand,
    /* M.config({format:'9:16'|'4:5'|'1:1'|'16:9', fps, duration, bpm, seed})
       Ширина/высота выставляются в CSS-переменные --W/--H и размер <html>/<body>. */
    config(o) {
      if (o.format && FORMATS[o.format]) [o.width, o.height] = FORMATS[o.format];
      if (o.seed != null) seed = o.seed;
      Object.assign(meta, o);
      const r = document.documentElement.style;
      r.setProperty('--W', meta.width + 'px'); r.setProperty('--H', meta.height + 'px');
      document.documentElement.style.width = document.body.style.width = meta.width + 'px';
      document.documentElement.style.height = document.body.style.height = meta.height + 'px';
      return M;
    },
    // сетка битов: M.beat(4) = время 4-го бита при meta.bpm
    beat(n) { return n * 60 / (meta.bpm || 120); },
    /* M.to(sel, {x:[0,100], o:[0,1]}, at, dur, ease, stagger)
       значение-массив = [from,to]; число = to (from = конец предыдущего твина или дефолт) */
    to(sel, props, at, dur, ease = E.smooth, stagger = 0) {
      $$(sel).forEach((el, i) => {
        for (const k in props) {
          const v = props[k]; let from, to;
          if (Array.isArray(v)) [from, to] = v;
          else { const tr = tracks.get(el)?.[k]; from = tr ? tr[tr.length - 1].to : DEF[k]; to = v; }
          addTween(el, k, from, to, at + i * stagger, dur, typeof ease === 'string' ? E[ease] : ease);
        }
      });
      return M;
    },
    set(sel, props, at = 0) {
      return M.to(sel, Object.fromEntries(Object.entries(props).map(([k, v]) => [k, [v, v]])), at, 0, E.linear);
    },
    // cb(p, t) вызывается каждый кадр после старта; p — прогресс 0..1 после easing
    fn(at, dur, cb, ease = E.linear) { fns.push({ at, dur, cb, ease }); fns.sort((a, b) => a.at - b.at); return M; },
    motionBlur(sel, k = 0.6) { $$(sel).forEach(el => mbEls.set(el, k)); return M; },
    sfx(name, at, gain = 1, pan = 0) { cues.push({ name, t: +at.toFixed(4), gain, pan }); return M; },
    /* разбить текст на буквы или слова (inline-block) для стаггера.
       Вложенные теги сохраняются: при 'word' тег = одно слово, при 'char' его текст режется внутри него. */
    split(sel, by = 'char') {
      const out = [];
      const walk = el => {
        [...el.childNodes].forEach(node => {
          if (node.nodeType === 1) {
            if (by === 'word') { node.style.display = 'inline-block'; out.push(node); } else walk(node);
            return;
          }
          if (node.nodeType !== 3) return;
          const frag = document.createDocumentFragment();
          const parts = by === 'word' ? node.textContent.split(/(\s+)/) : [...node.textContent];
          parts.forEach(ch => {
            if (!ch) return;
            if (/^\s+$/.test(ch)) { frag.appendChild(document.createTextNode(ch)); return; }
            const s = document.createElement('span');
            s.textContent = ch; s.style.display = 'inline-block'; frag.appendChild(s); out.push(s);
          });
          node.replaceWith(frag);
        });
      };
      $$(sel).forEach(walk);
      return out;
    },
    seek(t) {
      for (const el of tracks.keys()) apply(el, t);
      for (const f of fns) if (t >= f.at) f.cb(f.ease(f.dur <= 0 ? 1 : clamp((t - f.at) / f.dur)), t);
    },
  };
  window.M = M;
  window.__meta = () => meta;
  window.__seek = t => M.seek(t);
  window.__cues = () => cues;
})();
