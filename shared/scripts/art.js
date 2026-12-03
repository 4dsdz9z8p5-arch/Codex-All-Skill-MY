/* art.js — картинки кодом: фоны, формы, иконки, графики и вставки-макеты.
   Каждая функция возвращает строку SVG/HTML: её можно вставить в сайт, в сцену видео (motion.js)
   или в постер, который snap.mjs снимет в PNG. Всё детерминировано через seed. */
(() => {
  const mul = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let uid = 0; const id = p => `${p}${++uid}`;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const PALETTES = {
    nightViolet: { bg: '#0B0A0F', paper: '#F3F3F5', ink: '#0E0E12', text: '#FFFFFF', accent: '#7B5CFF', extra: ['#2DD4BF', '#FF3D77', '#2A1F55'], mesh: ['#2A1F55', '#7B5CFF', '#FF3D77', '#2DD4BF'] },
    candyStripes: { bg: '#111111', paper: '#FFFFFF', ink: '#0E0E12', text: '#FFFFFF', accent: '#FF3D8B', extra: ['#16C47F', '#12B5FF', '#FFA41B', '#9BE22D', '#7B5CFF'], mesh: ['#16C47F', '#12B5FF', '#FFA41B', '#FF3D8B', '#7B5CFF'] },
    glassGradient: { bg: '#7B2CFF', paper: '#F4F0FF', ink: '#14121C', text: '#FFFFFF', accent: '#E0902A', extra: ['#FF5BD8', '#5B3BFF', '#C38BFF'], mesh: ['#FF5BD8', '#5B3BFF', '#C38BFF', '#7B2CFF'] },
    mintSignal: { bg: '#06130F', paper: '#F2FBF7', ink: '#0A1A14', text: '#FFFFFF', accent: '#16C47F', extra: ['#FFD84D', '#0EA5E9'], mesh: ['#0B3B2C', '#16C47F', '#FFD84D', '#0EA5E9'] },
    paperMono: { bg: '#0E0E0E', paper: '#F4F2EE', ink: '#111111', text: '#F4F2EE', accent: '#FF4D2E', extra: ['#8A8A8A', '#D9D5CC'], mesh: ['#D9D5CC', '#F4F2EE', '#FF4D2E', '#8A8A8A'] },
    hotOrange: { bg: '#140A05', paper: '#FFF6EE', ink: '#1A0E06', text: '#FFFFFF', accent: '#FF6A13', extra: ['#FF3D8B', '#FFB020'], mesh: ['#FF6A13', '#FF3D8B', '#FFB020', '#3A1408'] },
  };

  // гладкий замкнутый контур через точки (Catmull-Rom -> Bezier)
  const smoothPath = (pts, closed = true) => {
    const n = pts.length, P = i => pts[(i + n) % n];
    let d = `M${P(0)[0].toFixed(1)},${P(0)[1].toFixed(1)}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = closed ? P(i - 1) : pts[Math.max(0, i - 1)], p1 = P(i), p2 = P(i + 1), p3 = closed ? P(i + 2) : pts[Math.min(n - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d + (closed ? 'Z' : '');
  };

  /* ---------- ИКОНКИ (линейные, 24×24, stroke) ---------- */
  const ICONS = {
    check: 'M5 12.5l4.5 4.5L19 7.5',
    x: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
    star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
    heart: 'M12 20s-7-4.4-9-8.6C1.6 8.3 3.6 5 6.8 5c2 0 3.3 1.1 5.2 3 1.9-1.9 3.2-3 5.2-3 3.2 0 5.2 3.3 3.8 6.4C19 15.6 12 20 12 20z',
    lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
    user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20a7.5 7.5 0 0115 0',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    rocket: 'M12 2c3.5 2.5 5 6.5 4.5 11L12 17l-4.5-4C7 8.5 8.5 4.5 12 2zM12 9.5v.01M7.5 13L5 15.5l2 2.5M16.5 13l2.5 2.5-2 2.5M10 19l2 3 2-3',
    sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
    clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
    globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
    code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
    chat: 'M4 5h16v11H9l-5 4z',
    bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0',
    search: 'M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM16 16l5 5',
    gift: 'M3 9h18v4H3zM5 13h14v8H5zM12 9v12M12 9C10 5 6.5 5 7 7.5S12 9 12 9zM12 9c2-4 5.5-4 5-1.5S12 9 12 9z',
    coin: 'M12 21a9 9 0 100-18 9 9 0 000 18zM14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.9 2.5 2-1 2-2.5 2c-1.2 0-2.1-.5-2.6-1.5M12 6.5V8M12 16v1.5',
    play: 'M7 4.5v15l12-7.5z',
    settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
    shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z',
    mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
    cpu: 'M7 7h10v10H7zM10 10h4v4h-4zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  };

  const ART = {
    PALETTES, ICONS, smoothPath, rng: seed => mul(seed),
    palette: name => PALETTES[name] || PALETTES.nightViolet,
    // контраст двух цветов по WCAG и выбор читаемого цвета текста поверх фона
    contrast(a, b) {
      const L = h => { const n = parseInt(h.replace('#', '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
        return .2126 * f(n >> 16 & 255) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };
      const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
    },
    readableOn: (bg, light = '#FFFFFF', dark = '#111111') => ART.contrast(bg, light) >= ART.contrast(bg, dark) ? light : dark,

    icon(name, { size = 24, stroke = 2, color = 'currentColor', fill = 'none' } = {}) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name] || ICONS.sparkle}"/></svg>`;
    },
    // иконка в плитке с градиентом и бликом (как плитки приложений)
    iconTile(name, { size = 120, from = '#7B5CFF', to = '#FF3D77', color = '#fff', radius = .28 } = {}) {
      const g = id('tg');
      return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
<rect width="100" height="100" rx="${radius * 100}" fill="url(#${g})"/><rect x="1" y="1" width="98" height="49" rx="${radius * 100}" fill="#fff" opacity=".12"/>
<g transform="translate(25 25) scale(2.083)" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name] || ICONS.sparkle}"/></g></svg>`;
    },

    /* ---------- ФОНЫ ---------- */
    // градиентная «сетка» из размытых пятен — главный фон стиля
    mesh({ w = 1080, h = 1920, colors = PALETTES.nightViolet.mesh, bg = null, seed = 1, count = 6, blur = 0.12, grain = .06 } = {}) {
      const r = mul(seed), f = id('mb'), n = id('gn');
      let blobs = '';
      for (let i = 0; i < count; i++) {
        const cx = r() * w, cy = r() * h, rr = (0.25 + r() * 0.35) * Math.max(w, h);
        blobs += `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${rr.toFixed(0)}" fill="${colors[i % colors.length]}" opacity="${(0.55 + r() * 0.45).toFixed(2)}"/>`;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs>
<filter id="${f}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(Math.max(w, h) * blur).toFixed(0)}"/></filter>
<filter id="${n}"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .9 0"/></filter></defs>
<rect width="100%" height="100%" fill="${bg || colors[0]}"/><g filter="url(#${f})">${blobs}</g>${grain ? `<rect width="100%" height="100%" filter="url(#${n})" opacity="${grain}" style="mix-blend-mode:overlay"/>` : ''}</svg>`;
    },
    // мягкое свечение-прожектор
    glow({ w = 1080, h = 1920, color = '#2A1F55', bg = '#0B0A0F', x = .5, y = .5, size = .6 } = {}) {
      const g = id('rg');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><radialGradient id="${g}" cx="${x}" cy="${y}" r="${size}"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${bg}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#${g})"/></svg>`;
    },
    // узор: точки / сетка / диагональные линии
    pattern({ w = 1080, h = 1920, type = 'dots', color = '#000', gap = 32, size = 2, opacity = .08 } = {}) {
      const p = id('pt');
      const cell = type === 'dots' ? `<circle cx="${gap / 2}" cy="${gap / 2}" r="${size}" fill="${color}"/>`
        : type === 'grid' ? `<path d="M${gap} 0V${gap}H0" fill="none" stroke="${color}" stroke-width="${size / 2}"/>`
        : `<path d="M0 ${gap}L${gap} 0" stroke="${color}" stroke-width="${size / 2}"/>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><pattern id="${p}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse">${cell}</pattern></defs><rect width="100%" height="100%" fill="url(#${p})" opacity="${opacity}"/></svg>`;
    },
    // слоёные волны внизу/вверху кадра
    waves({ w = 1080, h = 600, colors = ['#7B5CFF', '#FF3D77', '#2DD4BF'], amp = 40, seed = 2, layers = 3 } = {}) {
      const r = mul(seed); let s = '';
      for (let L = 0; L < layers; L++) {
        const pts = [], base = h * (.35 + L * .2), k = 2 + r() * 2, ph = r() * 6;
        for (let x = 0; x <= w; x += w / 12) pts.push([x, base + Math.sin(x / w * k * Math.PI + ph) * amp * (1 - L * .2)]);
        s += `<path d="${smoothPath(pts, false)} L${w},${h} L0,${h}Z" fill="${colors[L % colors.length]}" opacity="${(.9 - L * .15).toFixed(2)}"/>`;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${s}</svg>`;
    },

    /* ---------- ФОРМЫ И ИЛЛЮСТРАЦИИ ---------- */
    // органическая клякса с градиентом
    blob({ size = 400, from = '#7B5CFF', to = '#FF3D77', seed = 3, points = 8, wobble = .28 } = {}) {
      const r = mul(seed), g = id('bg'), c = size / 2, pts = [];
      for (let i = 0; i < points; i++) { const a = i / points * Math.PI * 2, rad = c * (1 - wobble + r() * wobble) * .92; pts.push([c + Math.cos(a) * rad, c + Math.sin(a) * rad]); }
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><path d="${smoothPath(pts)}" fill="url(#${g})"/></svg>`;
    },
    // орбиты: концентрические кольца с планетами-точками (тема «экосистема», «связи»)
    rings({ size = 600, color = '#7B5CFF', count = 4, dots = ['#FF3D77', '#2DD4BF', '#FFB020'], seed = 4, center = '' } = {}) {
      const r = mul(seed), c = size / 2; let s = '';
      for (let i = 1; i <= count; i++) {
        const rad = c * i / (count + .3);
        s += `<circle cx="${c}" cy="${c}" r="${rad.toFixed(1)}" fill="none" stroke="${color}" stroke-opacity="${(.5 - i * .08).toFixed(2)}" stroke-width="2" stroke-dasharray="${i % 2 ? '0' : '4 10'}"/>`;
        const a = r() * Math.PI * 2;
        s += `<circle cx="${(c + Math.cos(a) * rad).toFixed(1)}" cy="${(c + Math.sin(a) * rad).toFixed(1)}" r="${(size * .018 + r() * size * .012).toFixed(1)}" fill="${dots[i % dots.length]}"/>`;
      }
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${s}<circle cx="${c}" cy="${c}" r="${size * .09}" fill="${color}"/>${center ? `<g transform="translate(${c - size * .05} ${c - size * .05}) scale(${size * .1 / 24})" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[center]}"/></g>` : ''}</svg>`;
    },
    // изометрический куб (блоки, данные, «строим»)
    isoCube({ size = 200, top = '#9B85FF', left = '#7B5CFF', right = '#5B3BDF' } = {}) {
      const s = size, h = s / 2;
      return `<svg width="${s}" height="${s * 1.15}" viewBox="0 0 ${s} ${s * 1.15}" aria-hidden="true"><path d="M${h} 0L${s} ${s * .29}L${h} ${s * .58}L0 ${s * .29}Z" fill="${top}"/><path d="M0 ${s * .29}L${h} ${s * .58}V${s * 1.15}L0 ${s * .86}Z" fill="${left}"/><path d="M${s} ${s * .29}L${h} ${s * .58}V${s * 1.15}L${s} ${s * .86}Z" fill="${right}"/></svg>`;
    },

    /* ---------- ГРАФИКИ ---------- */
    chart: {
      bar({ values = [3, 5, 4, 7, 9], labels = [], w = 600, h = 360, colors = ['#7B5CFF'], radius = 12, gap = .35, labelColor = '#8a8799', font = 'Inter' } = {}) {
        const max = Math.max(...values), n = values.length, bw = w / n * (1 - gap), lh = labels.length ? 40 : 0; let s = '';
        values.forEach((v, i) => {
          const bh = (h - lh) * v / max, x = i * w / n + (w / n - bw) / 2, y = h - lh - bh;
          s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${radius}" fill="${colors[i % colors.length]}"/>`;
          if (labels[i]) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-family="${font}" font-size="24" fill="${labelColor}">${esc(labels[i])}</text>`;
        });
        return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">${s}</svg>`;
      },
      line({ values = [2, 4, 3, 6, 5, 8], w = 600, h = 300, color = '#7B5CFF', area = true, stroke = 6, dot = true } = {}) {
        const max = Math.max(...values), min = Math.min(...values), pad = stroke * 2, g = id('lg');
        const pts = values.map((v, i) => [pad + i * (w - 2 * pad) / (values.length - 1), pad + (h - 2 * pad) * (1 - (v - min) / (max - min || 1))]);
        const d = smoothPath(pts, false), last = pts[pts.length - 1];
        return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
${area ? `<path d="${d} L${last[0]},${h} L${pts[0][0]},${h}Z" fill="url(#${g})"/>` : ''}<path d="${d}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"/>${dot ? `<circle cx="${last[0]}" cy="${last[1]}" r="${stroke * 1.6}" fill="#fff" stroke="${color}" stroke-width="${stroke * .7}"/>` : ''}</svg>`;
      },
      donut({ values = [45, 30, 25], colors = ['#7B5CFF', '#FF3D77', '#2DD4BF'], size = 300, thickness = .22, label = '', labelColor = '#111', font = 'Inter Display' } = {}) {
        const total = values.reduce((a, b) => a + b, 0), r = size / 2 * (1 - thickness / 2), c = size / 2, L = 2 * Math.PI * r; let off = 0, s = '';
        values.forEach((v, i) => { const len = L * v / total; s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="${size * thickness / 2}" stroke-dasharray="${(len - 4).toFixed(1)} ${(L - len + 4).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 ${c} ${c})" stroke-linecap="butt"/>`; off += len; });
        return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img">${s}${label ? `<text x="${c}" y="${c}" dy=".35em" text-anchor="middle" font-family="${font}" font-weight="800" font-size="${size * .2}" fill="${labelColor}">${esc(label)}</text>` : ''}</svg>`;
      },
    },
    progressRing({ pct = 72, size = 200, color = '#7B5CFF', track = 'rgba(127,127,127,.2)', stroke = 16, label = true, labelColor = 'currentColor' } = {}) {
      const r = (size - stroke) / 2, c = size / 2, L = 2 * Math.PI * r;
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(L * pct / 100).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 ${c} ${c})"/>${label ? `<text x="${c}" y="${c}" dy=".35em" text-anchor="middle" font-family="Inter Display" font-weight="800" font-size="${size * .24}" fill="${labelColor}">${pct}%</text>` : ''}</svg>`;
    },

    /* ---------- ВСТАВКИ-МАКЕТЫ (HTML) ---------- */
    phone({ content = '', w = 360, theme = 'dark', notch = true } = {}) {
      const h = w * 2.05, bez = w * .035, scr = theme === 'dark' ? '#0f0f14' : '#ffffff';
      return `<div style="position:relative;width:${w}px;height:${h}px;border-radius:${w * .16}px;background:#1b1b20;padding:${bez}px;box-shadow:0 40px 80px -20px rgba(0,0,0,.45),inset 0 0 0 2px #2c2c33">
<div style="position:relative;width:100%;height:100%;border-radius:${w * .13}px;background:${scr};overflow:hidden">${notch ? `<div style="position:absolute;top:${w * .03}px;left:50%;width:${w * .3}px;height:${w * .085}px;margin-left:-${w * .15}px;border-radius:99px;background:#000;z-index:2"></div>` : ''}
<div style="position:absolute;inset:0;padding:${w * .14}px ${w * .06}px ${w * .06}px">${content}</div></div></div>`;
    },
    browser({ url = 'example.com', content = '', w = 900, h = 560, theme = 'light' } = {}) {
      const bar = theme === 'dark' ? '#1c1c22' : '#ECECF0', body = theme === 'dark' ? '#0f0f14' : '#fff', fg = theme === 'dark' ? '#8d8a9c' : '#6b6878';
      return `<div style="width:${w}px;height:${h}px;border-radius:22px;overflow:hidden;background:${body};box-shadow:0 30px 70px -20px rgba(0,0,0,.35);border:1px solid rgba(127,127,127,.2)">
<div style="height:56px;background:${bar};display:flex;align-items:center;gap:10px;padding:0 20px"><i style="width:14px;height:14px;border-radius:50%;background:#FF5F57"></i><i style="width:14px;height:14px;border-radius:50%;background:#FEBC2E"></i><i style="width:14px;height:14px;border-radius:50%;background:#28C840"></i>
<div style="margin-left:18px;flex:1;height:32px;border-radius:10px;background:${body};display:flex;align-items:center;padding:0 14px;font:500 17px 'Inter',sans-serif;color:${fg}">🔒 ${esc(url)}</div></div>
<div style="position:relative;height:${h - 56}px;overflow:hidden">${content}</div></div>`;
    },
    terminal({ title = 'zsh', lines = ['$ npm run build', '✓ готово за 1.2 с'], w = 860, font = 26 } = {}) {
      const body = lines.map(l => {
        const c = /^\$|^>/.test(l) ? '#e6e6e6' : /^✓|ok|готов/i.test(l) ? '#28C840' : /^✗|error|ошибк/i.test(l) ? '#FF5F57' : '#9a97a8';
        return `<div style="color:${c}">${esc(l)}</div>`;
      }).join('');
      return `<div style="width:${w}px;border-radius:24px;overflow:hidden;background:#0d0d12;border:1px solid #2a2a33;box-shadow:0 30px 70px -20px rgba(0,0,0,.6)">
<div style="height:52px;display:flex;align-items:center;gap:10px;padding:0 20px;background:#16161c"><i style="width:14px;height:14px;border-radius:50%;background:#FF5F57"></i><i style="width:14px;height:14px;border-radius:50%;background:#FEBC2E"></i><i style="width:14px;height:14px;border-radius:50%;background:#28C840"></i><span style="margin-left:14px;font:600 18px 'Inter';color:#8d8a9c">${esc(title)}</span></div>
<div style="padding:26px 30px;font:500 ${font}px/1.55 'JetBrains Mono',monospace">${body}</div></div>`;
    },
    chat({ messages = [{ from: 'me', text: 'Привет!' }, { from: 'ai', text: 'Чем помочь?' }], w = 720, accent = '#7B5CFF', font = 30 } = {}) {
      return `<div style="width:${w}px;display:flex;flex-direction:column;gap:16px;font:500 ${font}px/1.35 'Inter',sans-serif">` + messages.map(m => {
        const me = m.from === 'me';
        return `<div style="align-self:${me ? 'flex-end' : 'flex-start'};max-width:78%;padding:18px 24px;border-radius:28px;${me ? `border-bottom-right-radius:8px;background:${accent};color:#fff` : 'border-bottom-left-radius:8px;background:#EDEDF2;color:#111'}">${esc(m.text)}</div>`;
      }).join('') + '</div>';
    },
    // s — масштаб вставки: 1 = кадр видео 1080 px, ≈ .5–.6 = сайт/десктоп, ≈ .45 = мобильный сайт
    toast({ icon = 'bell', title = 'Уведомление', text = 'Задача выполнена', w = 760, accent = '#7B5CFF', theme = 'light', s = 1 } = {}) {
      const z = v => +(v * s).toFixed(1);
      const bg = theme === 'dark' ? 'rgba(28,26,36,.86)' : 'rgba(255,255,255,.94)', fg = theme === 'dark' ? '#fff' : '#111', sub = theme === 'dark' ? '#9a97a8' : '#5f5c6b';
      return `<div style="width:${z(w)}px;display:flex;gap:${z(22)}px;align-items:center;padding:${z(24)}px ${z(28)}px;border-radius:${z(30)}px;background:${bg};backdrop-filter:blur(24px);box-shadow:0 ${z(24)}px ${z(60)}px -${z(16)}px rgba(0,0,0,.35);font-family:'Inter',sans-serif;line-height:1.25">
<div style="flex:none;width:${z(72)}px;height:${z(72)}px;border-radius:${z(20)}px;background:${accent};display:grid;place-items:center">${ART.icon(icon, { size: z(38), color: ART.readableOn(accent) })}</div>
<div style="min-width:0"><div style="font-weight:700;font-size:${z(30)}px;color:${fg}">${esc(title)}</div><div style="font-weight:500;font-size:${z(26)}px;color:${sub};margin-top:${z(4)}px">${esc(text)}</div></div></div>`;
    },
    statCard({ label = 'Выручка', value = '1,2 млн ₽', delta = '+24%', spark = [3, 4, 3, 6, 5, 8, 9], w = 520, accent = '#16C47F', theme = 'light', s = 1 } = {}) {
      const z = v => +(v * s).toFixed(1);
      const bg = theme === 'dark' ? '#16161c' : '#fff', fg = theme === 'dark' ? '#fff' : '#111', sub = theme === 'dark' ? '#8d8a9c' : '#5f5c6b';
      return `<div style="width:${z(w)}px;padding:${z(32)}px ${z(34)}px;border-radius:${z(32)}px;background:${bg};box-shadow:0 ${z(24)}px ${z(60)}px -${z(18)}px rgba(0,0,0,.25);font-family:'Inter',sans-serif;border:1px solid rgba(127,127,127,.15)">
<div style="font-weight:500;font-size:${z(24)}px;line-height:1.3;color:${sub}">${esc(label)}</div>
<div style="display:flex;align-items:baseline;flex-wrap:wrap;gap:${z(8)}px ${z(16)}px;margin-top:${z(10)}px"><div style="font:800 ${z(56)}px/1.1 'Inter Display',sans-serif;letter-spacing:-.03em;color:${fg}">${esc(value)}</div><div style="font-weight:700;font-size:${z(24)}px;line-height:1.3;color:${accent}">${esc(delta)}</div></div>
<div style="margin-top:${z(18)}px">${ART.chart.line({ values: spark, w: z(w - 68), h: z(110), color: accent, stroke: Math.max(2.5, z(5)) })}</div></div>`;
    },
    avatar({ name = 'Анна Ким', size = 96, colors = ['#7B5CFF', '#FF3D77', '#2DD4BF', '#FFB020', '#16C47F'] } = {}) {
      const ini = name.split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase(), c = colors[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % colors.length];
      const fg = ART.readableOn(c);   // цвет инициалов выбирается по яркости фона (контраст ≥ 4.5)
      return `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${c};color:${fg};display:grid;place-items:center;font:700 ${size * .38}px 'Inter',sans-serif;box-shadow:0 0 0 ${size * .05}px #fff">${esc(ini)}</div>`;
    },
    sticker({ text = 'NEW', bg = '#FFD84D', color = '#111', rot = -8, size = 34 } = {}) {
      return `<div style="display:inline-block;transform:rotate(${rot}deg);padding:${size * .35}px ${size * .7}px;border-radius:${size * .5}px;background:${bg};color:${color};font:800 ${size}px 'Inter Display',sans-serif;box-shadow:0 ${size * .3}px 0 rgba(0,0,0,.18),0 0 0 ${size * .12}px #fff">${esc(text)}</div>`;
    },
    pill({ text = 'Метка', bg = 'rgba(123,92,255,.12)', color = '#7B5CFF', icon = null, size = 24 } = {}) {
      return `<span style="display:inline-flex;align-items:center;gap:${size * .4}px;padding:${size * .35}px ${size * .75}px;border-radius:99px;background:${bg};color:${color};font:600 ${size}px 'Inter',sans-serif">${icon ? ART.icon(icon, { size: size * 1.1, color }) : ''}${esc(text)}</span>`;
    },
    codeCard({ code = 'const x = 42', w = 820, font = 26, title = 'index.js' } = {}) {
      const T = { com: '#7f848e', str: '#98c379', kw: '#c678dd', num: '#d19a66', fn: '#61afef' };
      const TOK = /(\/\/[^\n]*|#[^\n]*)|('[^'\n]*'?|"[^"\n]*"?)|\b(const|let|var|await|async|return|import|from|def|if|else|for|while|function|class|new)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()/g;
      let out = '', last = 0;
      for (const m of code.matchAll(TOK)) { const k = m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'kw' : m[4] ? 'num' : 'fn'; out += esc(code.slice(last, m.index)) + `<span style="color:${T[k]}">${esc(m[0])}</span>`; last = m.index + m[0].length; }
      out += esc(code.slice(last));
      return `<div style="width:${w}px;border-radius:24px;overflow:hidden;background:#16161c;border:1px solid #2a2a33;box-shadow:0 30px 70px -20px rgba(0,0,0,.6)"><div style="padding:16px 24px;font:600 18px 'Inter';color:#8d8a9c;border-bottom:1px solid #2a2a33">${esc(title)}</div><pre style="margin:0;padding:24px 28px;font:500 ${font}px/1.6 'JetBrains Mono',monospace;color:#e6e6e6;white-space:pre">${out}</pre></div>`;
    },
  };
  if (typeof window !== 'undefined') window.ART = ART;
  if (typeof module !== 'undefined') module.exports = ART;
})();
