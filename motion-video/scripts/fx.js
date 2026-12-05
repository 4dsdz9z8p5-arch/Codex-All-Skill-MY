/* fx.js — библиотека готовых анимаций и переходов поверх motion.js */
(() => {
  const { E, $, $$ } = M;
  const FX = {
    /* ===== ТЕКСТ ===== */
    // буквы всплывают из размытия снизу (главный приём кинетической типографики)
    textBlurIn(sel, at, { stagger = .028, dur = .7, y = 60, blur = 14, sfx = 'swish' } = {}) {
      const ch = M.split(sel);
      M.to(ch, { y: [y, 0], o: [0, 1], blur: [blur, 0] }, at, dur, E.smooth, stagger);
      if (sfx) M.sfx(sfx, at);
      return ch;
    },
    // слова выпрыгивают пружиной по одному
    wordPop(sel, at, { stagger = .09, dur = .6, sfx = 'pop' } = {}) {
      const w = M.split(sel, 'word');
      M.to(w, { scale: [.4, 1], o: [0, 1], y: [30, 0] }, at, dur, E.pop, stagger);
      if (sfx) w.forEach((_, i) => M.sfx(sfx, at + i * stagger, .6));
      return w;
    },
    // буквы уходят вверх с размытием
    textOut(sel, at, { stagger = .015, dur = .4 } = {}) {
      M.to($$(sel), { y: -50, o: 0, blur: 10 }, at, dur, E.inCubic, stagger);
    },
    // печатная машинка + мигающая каретка
    typewriter(sel, text, at, { cps = 22, caret = true, sfx = 'type' } = {}) {
      const el = $(sel), dur = text.length / cps;
      M.fn(at, dur + 10, (p, t) => {
        const n = Math.min(text.length, Math.floor((t - at) * cps));
        const blink = caret && Math.floor(t * 2.2) % 2 === 0 ? '▍' : ' ';
        el.textContent = text.slice(0, n) + (caret ? blink : '');
      });
      if (sfx) for (let i = 0; i < text.length; i += 2) M.sfx(sfx, at + i / cps, .35 + M.rand() * .2);
      return at + dur;
    },
    // буквы встают волной (синусоида со сдвигом фазы)
    wave(chars, at, dur, { amp = 40, freq = 1.4, phase = .55 } = {}) {
      M.fn(at, dur, (p, t) => {
        const env = Math.sin(Math.PI * Math.min(1, p * 1.15));
        chars.forEach((c, i) => { c.style.translate = `0 ${-Math.sin((t - at) * freq * 2 * Math.PI - i * phase) * amp * env}px`; });
      });
    },
    // замена слова: старые буквы уходят вниз, новые падают сверху
    replaceText(sel, newText, at, { stagger = .03, sfx = 'swish' } = {}) {
      const el = $(sel), oldTxt = el.textContent;
      const box = document.createElement('span'); box.style.cssText = 'position:relative;display:inline-block';
      const a = document.createElement('span'), b = document.createElement('span');
      a.textContent = oldTxt; b.textContent = newText; b.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap';
      el.textContent = ''; box.append(a, b); el.appendChild(box);
      const ca = M.split(a), cb = M.split(b);
      M.to(ca, { y: [0, 60], o: [1, 0], blur: [0, 8] }, at, .35, E.inCubic, stagger);
      M.to(cb, { y: [-60, 0], o: [0, 1], blur: [8, 0] }, at + .12, .5, E.smooth, stagger);
      M.fn(at + .1, 0, () => { b.style.position = 'relative'; a.style.position = 'absolute'; a.style.left = '0'; });
      M.fn(0, 0, (p, t) => { if (t < at + .1) { b.style.position = 'absolute'; a.style.position = 'relative'; } });
      if (sfx) M.sfx(sfx, at);
    },
    // свечение нарастает (text-shadow + яркость)
    glow(sel, at, dur, { color = '120,90,255', max = 60 } = {}) {
      const el = $(sel);
      M.fn(0, 0, (p, t) => {
        const k = M.clamp((t - at) / dur); const e = E.smooth(k);
        el.style.textShadow = k > 0 ? `0 0 ${e * max * .3}px rgba(${color},${e}), 0 0 ${e * max}px rgba(${color},${e * .8})` : 'none';
      });
    },
    // числовой счётчик с разрядами
    counter(sel, at, dur, from, to, { ease = E.outExpo, suffix = '', sfx = 'tick' } = {}) {
      const el = $(sel), fmt = v => Math.round(v).toLocaleString('ru-RU').replace(/ /g, ' ');
      M.fn(0, 0, (p, t) => {
        const k = ease(M.clamp((t - at) / dur));
        el.textContent = fmt(M.lerp(from, to, k)) + (k >= 1 ? suffix : '');
      });
      if (sfx) for (let i = 0; i < 14; i++) { const k = i / 14; M.sfx(sfx, at + dur * k * k, .25 + .02 * i, 0); }
    },

    /* ===== ОБЪЕКТЫ / UI ===== */
    popIn(sel, at, { stagger = .06, from = .6, sfx = 'pop' } = {}) {
      M.to(sel, { scale: [from, 1], o: [0, 1], blur: [10, 0] }, at, .7, E.pop, stagger);
      if (sfx) $$(sel).forEach((_, i) => M.sfx(sfx, at + i * stagger, .7));
    },
    // стеклянная карточка: всплытие снизу + расфокус -> фокус
    cardRise(sel, at, { y = 120, sfx = 'whoosh' } = {}) {
      M.to(sel, { y: [y, 0], o: [0, 1], blur: [24, 0], scale: [.94, 1] }, at, .9, E.smooth);
      if (sfx) M.sfx(sfx, at, .7);
    },
    // курсор летит к точке, жмёт (scale down/up), опционально ripple
    cursorClick(cursorSel, x, y, at, { travel = .55, sfx = 'click' } = {}) {
      M.to(cursorSel, { x, y }, at, travel, E.inOutCubic);
      M.to(cursorSel, { scale: [1, .78] }, at + travel, .08, E.outQuad);
      M.to(cursorSel, { scale: [.78, 1] }, at + travel + .08, .25, E.pop);
      if (sfx) M.sfx(sfx, at + travel);
      return at + travel;
    },
    // ползунок: заполнение шкалы + ручка
    slider(fillSel, knobSel, at, dur, fromPct, toPct, widthPx) {
      M.fn(0, 0, (p, t) => {
        const k = E.inOutCubic(M.clamp((t - at) / dur)), v = M.lerp(fromPct, toPct, k);
        $(fillSel).style.width = v + '%'; $(knobSel).style.left = (v / 100 * widthPx) + 'px';
      });
    },
    // рисование SVG-линии (stroke-dashoffset); dashed=true — бегущий пунктир
    drawPath(sel, at, dur, { ease = E.inOutCubic, dashed = false, dash = 6, gap = 10 } = {}) {
      $$(sel).forEach(path => {
        const L = path.getTotalLength();
        M.fn(0, 0, (p, t) => {
          const k = ease(M.clamp((t - at) / dur)), shown = k * L;
          if (!dashed) { path.style.strokeDasharray = `${L} ${L}`; path.style.strokeDashoffset = L * (1 - k); return; }
          const pat = [];   // пунктир «прорастает»: штрихи только на пройденной длине
          for (let d = 0; d < shown; d += dash + gap) pat.push(Math.min(dash, shown - d), gap);
          pat.push(0, L * 2);
          path.style.strokeDasharray = pat.join(' ');
        });
      });
    },
    // бегущая точка по пути (данные «текут» между узлами)
    travelDot(dotSel, pathSel, at, dur) {
      const path = $(pathSel), dot = $(dotSel), L = path.getTotalLength();
      M.fn(0, 0, (p, t) => {
        const k = M.clamp((t - at) / dur); const pt = path.getPointAtLength(E.inOutCubic(k) * L);
        dot.style.opacity = k > 0 && k < 1 ? 1 : 0; dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
      });
    },
    // карусель иконок с моушн-блюром (скорость -> размытие)
    carousel(rowSel, at, dur, dist, { sfx = 'whoosh' } = {}) {
      M.motionBlur(rowSel, .55);
      M.to(rowSel, { x: [dist, -dist] }, at, dur, E.inOutExpo);
      if (sfx) M.sfx(sfx, at + dur * .35);
    },
    shake(sel, at, { amp = 14, dur = .35 } = {}) {
      M.fn(0, 0, (p, t) => {
        const k = M.clamp((t - at) / dur); const a = k > 0 && k < 1 ? amp * (1 - k) : 0;
        $(sel).style.translate = `${Math.sin(t * 90) * a}px ${Math.cos(t * 70) * a * .4}px`;
      });
      M.sfx('thud', at, .8);
    },

    /* ===== ПЕРЕХОДЫ МЕЖДУ СЦЕНАМИ ===== */
    // показать сцену только в окне [a,b)
    window(sel, a, b) { M.fn(0, 0, (p, t) => { $(sel).style.visibility = t >= a && t < b ? 'visible' : 'hidden'; }); },
    // 1) blur-push: старая уезжает с моушн-блюром, новая въезжает
    blurPush(outSel, inSel, at, { dur = .55, dir = -1, dist = 1100 } = {}) {
      M.motionBlur(outSel, .5); M.motionBlur(inSel, .5);
      M.to(outSel, { x: [0, dir * dist], o: [1, .2] }, at, dur, E.inExpo);
      M.to(inSel, { x: [-dir * dist, 0], o: [.2, 1] }, at + dur * .55, dur, E.outExpo);
      M.sfx('whoosh', at + dur * .3);
    },
    // 2) zoom-through: камера «влетает» в объект, следующая сцена выныривает из масштаба
    zoomThrough(outSel, inSel, at, { dur = .5 } = {}) {
      M.to(outSel, { scale: [1, 6], o: [1, 0], blur: [0, 30] }, at, dur, E.inExpo);
      M.to(inSel, { scale: [.4, 1], o: [0, 1], blur: [30, 0] }, at + dur * .8, dur * 1.3, E.outExpo);
      M.sfx('riser', at - .45, .6); M.sfx('impact', at + dur * .85, .8);
    },
    // 3) цветные полосы (stripes / slat wipe): полосы залетают по очереди, закрывают кадр, уходят
    stripes(layerSel, at, colors, { dur = .45, hold = .15, n = 9, exitOut = true } = {}) {
      const layer = $(layerSel), H = M.meta.height, W = M.meta.width, h = H / n;
      const bars = [];
      for (let i = 0; i < n; i++) {
        const b = document.createElement('div');
        b.style.cssText = `position:absolute;left:0;top:${i * h - 1}px;width:${W}px;height:${h + 2}px;background:${colors[i % colors.length]}`;
        layer.appendChild(b); bars.push(b);
        const side = i % 2 ? 1 : -1, st = at + i * .03;
        M.to(b, { x: [side * W * 1.05, 0] }, st, dur, E.outExpo);
        if (exitOut) M.to(b, { x: [0, -side * W * 1.05] }, st + dur + hold, dur, E.inExpo);
      }
      M.motionBlur(bars, .35);
      M.sfx('swipe', at); if (exitOut) M.sfx('swipe', at + dur + hold, .7);
      return bars;
    },
    // 4) mask-reveal: круг раскрывается из точки (clip-path)
    irisReveal(sel, at, { dur = .7, cx = 50, cy = 50 } = {}) {
      M.fn(0, 0, (p, t) => {
        const k = E.inOutCubic(M.clamp((t - at) / dur));
        $(sel).style.clipPath = `circle(${k * 120}% at ${cx}% ${cy}%)`;
      });
      M.sfx('whoosh', at, .6);
    },
    // 5) затемнение-финал: сцена гаснет, поверх проявляется логотип/CTA
    dimTo(sceneSel, overSel, at, { dur = .6 } = {}) {
      M.to(sceneSel, { bright: [1, .35], blur: [0, 6] }, at, dur, E.smooth);
      M.to(overSel, { o: [0, 1], scale: [1.15, 1], blur: [16, 0] }, at + .1, dur, E.smooth);
      M.sfx('impact', at + .1, .6);
    },
    // 6) flash-cut: белая вспышка на стыке
    flash(sel, at, { dur = .25 } = {}) {
      M.to(sel, { o: [0, 1] }, at, dur * .3, E.outQuad);
      M.to(sel, { o: [1, 0] }, at + dur * .3, dur * .7, E.inQuad);
    },
    /* 7) ОБЪЕКТ-МОСТ (match cut): элемент сцены A перелетает и превращается в элемент сцены B.
       Копия from летит в прямоугольник to (позиция + размер), затем подменяется оригиналом to.
       Оба элемента должны быть в DOM; сцены переключи FX.window так, чтобы B появилась к at+dur. */
    bridge(fromSel, toSel, at, { dur = .7, ease = E.inOutCubic, layer = 'body', sfx = 'whoosh' } = {}) {
      const a = $(fromSel), b = $(toSel), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const ghost = a.cloneNode(true); ghost.removeAttribute('id');
      ghost.style.cssText += `;position:absolute;left:${ra.left}px;top:${ra.top}px;width:${ra.width}px;height:${ra.height}px;margin:0;transform-origin:0 0;z-index:60;visibility:hidden`;
      $(layer).appendChild(ghost);
      M.to(ghost, { x: [0, rb.left - ra.left], y: [0, rb.top - ra.top], sx: [1, rb.width / ra.width], sy: [1, rb.height / ra.height] }, at, dur, ease);
      M.motionBlur(ghost, .35);
      M.fn(0, 0, (p, t) => {
        const on = t >= at && t < at + dur;
        ghost.style.visibility = on ? 'visible' : 'hidden';
        a.style.visibility = t < at ? '' : 'hidden';
        b.style.visibility = t >= at + dur ? '' : 'hidden';
      });
      if (sfx) M.sfx(sfx, at + dur * .2, .7);
    },

    /* ===== ДОПОЛНИТЕЛЬНЫЕ ЭФФЕКТЫ ИЗ РЕФЕРЕНСОВ ===== */
    // растяжение слова с рамкой выделения и ручками (как в редакторе)
    stretch(sel, at, dur, { to = 1.5, box = true, color = '#7B5CFF' } = {}) {
      const el = $(sel);
      el.style.display = 'inline-block'; el.style.transformOrigin = '0 50%';
      if (box) {
        el.style.position = 'relative';
        const f = document.createElement('div');
        f.style.cssText = `position:absolute;inset:-14px -18px;border:3px solid ${color};pointer-events:none;transform-origin:0 50%`;
        f.innerHTML = ['0%', '100%'].map(x => ['0%', '100%'].map(y => `<i style="position:absolute;left:${x};top:${y};width:16px;height:16px;margin:-8px;background:#fff;border:3px solid ${color}"></i>`).join('')).join('');
        el.appendChild(f);
      }
      M.to(el, { sx: [1, to] }, at, dur, E.pop);
      M.sfx('swish', at, .7);
    },
    // столбики-эквалайзер растут со стаггером (bounce-сцены, графики)
    equalizer(containerSel, at, { heights = [20, 40, 70, 110], width = 120, gap = 20, color = 'linear-gradient(#ffd27a,#e8a23a)', stagger = .08 } = {}) {
      const c = $(containerSel); c.style.display = 'flex'; c.style.alignItems = 'flex-end'; c.style.gap = gap + 'px';
      const bars = heights.map(h => {
        const b = document.createElement('div');
        b.style.cssText = `width:${width}px;height:${h}px;border-radius:10px;background:${color};transform-origin:50% 100%`;
        c.appendChild(b); return b;
      });
      M.to(bars, { sy: [0.05, 1] }, at, .6, E.pop, stagger);
      bars.forEach((_, i) => M.sfx('pop', at + i * stagger, .4));
      return bars;
    },
    // маркер-выделение под словом (заливка слева направо)
    highlight(sel, at, { dur = .45, color = 'rgba(80,200,255,.85)' } = {}) {
      const el = $(sel);
      el.style.backgroundImage = `linear-gradient(${color},${color})`; el.style.backgroundRepeat = 'no-repeat';
      el.style.backgroundPosition = '0 50%'; el.style.padding = '0 .15em'; el.style.borderRadius = '.12em';
      M.fn(0, 0, (p, t) => { el.style.backgroundSize = `${E.smooth(M.clamp((t - at) / dur)) * 100}% 100%`; });
      M.sfx('swish', at, .5);
    },
    // печать кода с подсветкой синтаксиса (окно редактора/терминала)
    codeType(sel, code, at, { cps = 38, sfx = 'type', theme = { kw: '#c678dd', str: '#98c379', num: '#d19a66', fn: '#61afef', com: '#7f848e' } } = {}) {
      const el = $(sel), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      // однопроходный токенизатор: каждый фрагмент красится ровно один раз
      const TOK = /(\/\/[^\n]*|#[^\n]*)|('[^'\n]*'?|"[^"\n]*"?)|\b(const|let|var|await|async|return|import|from|def|if|else|for|while|function|class|new)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()/g;
      const paint = s => {
        let out = '', last = 0;
        for (const m of s.matchAll(TOK)) {
          const kind = m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'kw' : m[4] ? 'num' : 'fn';
          out += esc(s.slice(last, m.index)) + `<span style="color:${theme[kind]}">${esc(m[0])}</span>`;
          last = m.index + m[0].length;
        }
        return out + esc(s.slice(last));
      };
      el.style.whiteSpace = 'pre';
      M.fn(0, 0, (p, t) => {
        const n = M.clamp(Math.floor((t - at) * cps), 0, code.length);
        el.innerHTML = paint(code.slice(0, n)) + (n < code.length && t >= at ? '<span style="opacity:.8">▍</span>' : '');
      });
      if (sfx) for (let i = 0; i < code.length; i += 3) if (code[i] !== ' ') M.sfx(sfx, at + i / cps, .3 + M.rand() * .15);
      return at + code.length / cps;
    },
    // частицы: сердечки/эмодзи/конфетти из точки (детерминированная физика)
    particles(layerSel, x, y, at, { count = 18, items = ['❤️'], colors = null, size = 46, speed = 900, spread = 120, gravity = 1400, life = 1.4, dir = -90, sfx = 'bubble' } = {}) {
      const layer = $(layerSel), ps = [];
      layer.dataset.qaIgnore = '1';   // частицы законно вылетают за края — не проверять раскладкой
      for (let i = 0; i < count; i++) {
        const d = document.createElement('div');
        const ang = (dir + M.rand(-spread / 2, spread / 2)) * Math.PI / 180, v = speed * M.rand(.45, 1);
        const conf = !!colors;
        d.textContent = conf ? '' : items[i % items.length];
        d.style.cssText = `position:absolute;left:${x}px;top:${y}px;font-size:${size * M.rand(.6, 1.1)}px;line-height:1;` +
          (conf ? `width:${size * .35}px;height:${size * .6}px;background:${colors[i % colors.length]};border-radius:3px;` : '');
        layer.appendChild(d);
        ps.push({ d, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, rot: M.rand(-540, 540), delay: M.rand(0, .12) });
      }
      M.fn(0, 0, (p, t) => ps.forEach(q => {
        const k = t - at - q.delay;
        if (k < 0 || k > life) { q.d.style.opacity = 0; return; }
        const px = q.vx * k, py = q.vy * k + gravity * k * k / 2;
        q.d.style.opacity = Math.min(1, (life - k) / (life * .35));
        q.d.style.transform = `translate(${px}px,${py}px) rotate(${q.rot * k}deg) scale(${Math.min(1, k * 8)})`;
      }));
      if (sfx) M.sfx(sfx, at, .6);
    },
    // субтитры по словам (синхрон с озвучкой): words = [[t, 'слово'], ...]
    captions(sel, words, { hold = 1.2, accent = null } = {}) {
      const el = $(sel);
      M.fn(0, 0, (p, t) => {
        const cur = words.filter(([wt]) => wt <= t && t < wt + hold).slice(-3);
        el.innerHTML = cur.map(([wt, w], i) => {
          const k = M.clamp((t - wt) / .25), e = E.pop(k);
          const col = accent && i === cur.length - 1 ? `color:${accent};` : '';
          return `<span style="display:inline-block;${col}transform:translateY(${(1 - e) * 30}px) scale(${.7 + .3 * e});opacity:${k}">${w}</span>`;
        }).join(' ');
      });
    },
    // глобус из точек (canvas), вращается; регионы окрашиваются по прогрессу paintAt
    dotGlobe(canvasSel, at, dur, { r = 260, dot = 5, base = '#a9afbd', colors = ['#ff4d8b', '#7b5cff', '#2dd4bf', '#ffb020'], paintAt = null, speed = .35 } = {}) {
      const cv = $(canvasSel), ctx = cv.getContext('2d'), W = cv.width, H = cv.height, pts = [];
      for (let lat = -80; lat <= 80; lat += 7) for (let lon = 0; lon < 360; lon += 7 / Math.cos(lat * Math.PI / 180)) {
        // «суша» — псевдо-материки шумом от координат (детерминированно)
        const land = Math.sin(lon * .05) * Math.cos(lat * .09) + Math.sin(lon * .11 + lat * .07) > .35;
        if (land) pts.push([lat * Math.PI / 180, lon * Math.PI / 180, colors[Math.floor((lon / 90) % colors.length)]]);
      }
      M.fn(0, 0, (p, t) => {
        ctx.clearRect(0, 0, W, H);
        if (t < at) return;
        const rot = (t - at) * speed * 2 * Math.PI / 4, paint = paintAt == null ? 0 : M.clamp((t - paintAt) / 1.2);
        for (const [la, lo, c] of pts) {
          const x = Math.cos(la) * Math.sin(lo + rot), z = Math.cos(la) * Math.cos(lo + rot), y = Math.sin(la);
          if (z < 0) continue;
          const painted = (Math.sin(lo * 3) * .5 + .5) < paint;
          ctx.globalAlpha = .35 + .65 * z; ctx.fillStyle = painted ? c : base;
          ctx.beginPath(); ctx.arc(W / 2 + x * r, H / 2 - y * r, dot * (.6 + .4 * z), 0, 7); ctx.fill();
        }
      });
    },
    // 3D-наклон карточки (перспектива задаётся родителю: perspective:1600px)
    tilt3D(sel, at, dur, { rx = 12, ry = -18 } = {}) {
      M.to(sel, { rx: [rx, 0], ry: [ry, 0], scale: [.9, 1], o: [0, 1] }, at, dur, E.smooth);
      M.sfx('whoosh', at, .5);
    },
  };
  window.FX = FX;
})();
