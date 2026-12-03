const root = document.querySelector('[data-composition-id]');
const timeline = gsap.timeline({ paused: true });
const words = JSON.parse(document.querySelector('#word-times').textContent);

const entrance = {
  0: { scale: .83, y: 44, ease: 'back.out(1.5)' },
  1: { x: -82, ease: 'power2.out' },
  2: { opacity: 0, ease: 'power1.inOut' },
  4: { y: 64, ease: 'power2.out' },
  5: { scale: .9, ease: 'power2.out' },
  6: { opacity: 0, ease: 'power2.in' },
  7: { x: 70, ease: 'power2.out' },
  8: { y: 46, ease: 'power2.inOut' },
  9: { scale: .88, ease: 'back.out(1.15)' },
  10: { opacity: 0, ease: 'power1.out' },
  13: { y: 52, ease: 'bounce.out' },
  14: { x: -52, ease: 'power2.out' },
  16: { y: 40, ease: 'power1.inOut' },
  17: { opacity: 0, ease: 'power2.out' },
  20: { scale: .84, ease: 'elastic.out(1,.7)' },
  21: { x: -64, ease: 'power2.out' },
  22: { y: 40, ease: 'power2.out' },
  23: { scale: .86, ease: 'back.out(1.5)' },
};
const cameraBeats = {
  0: ['codex', 1.055, 13],
  5: ['speed', 1.07, -17],
  9: ['understands', 1.065, 12],
  16: ['functions', 1.075, -15],
  22: ['output', 1.06, 9],
};
const elementBeats = {
  0: ['training','codex','turn'],
  1: ['repetitive','engineering','tasks'],
  4: ['modern','software','development'],
  5: ['speed','sacrificing'],
  6: ['code','quality','quality'],
  7: ['well-trained','model','model'],
  8: ['bridges','gap','gap','gap'],
  9: ['refining','codex','understands'],
  13: ['eliminate','hours'],
  16: ['writing','functions','scratch'],
  20: ['ultimately'],
  21: ['training','codex','leverage'],
  22: ['boosts','output','helps'],
  23: ['stronger','code'],
};
function findBeat(beats, text) {
  return beats.find(word => word.text.toLowerCase().replace(/[^a-z-]+/g, '') === text);
}
function connectToWord(element, beat, time) {
  element.dataset.interactAt = time;
  element.dataset.interactWord = beat?.text ?? '';
}

for (const scene of root.querySelectorAll('.scene')) {
  const start = Number(scene.dataset.start);
  const duration = Number(scene.dataset.duration);
  const end = start + duration;
  const id = Number(scene.id.split('-').at(-1));
  const lead = id === 0 ? 0 : .035;
  const beats = words.filter(word => word.start >= start && word.start < end - .000001);
  const artwork = scene.querySelector('.art');
  timeline.from(artwork, { ...entrance[id], duration: Math.min(.49, duration * .44) }, start + lead);
  timeline.from(scene.querySelector('.heading'), {
    opacity: 0, y: -17, duration: Math.min(.25, duration / 3), ease: 'power2.out',
  }, start + lead);

  const camera = cameraBeats[id];
  if (camera) {
    const [word, scale, x] = camera;
    const time = Math.max(start + .12, findBeat(beats, word)?.start ?? start);
    const available = end - time - .035;
    if (available > .24) {
      const stage = scene.querySelector('.scene-content');
      const push = available * .52;
      timeline.to(stage, { scale, x, transformOrigin: '50% 57%', duration: push, ease: 'power2.inOut' }, time);
      timeline.to(stage, { scale: 1, x: 0, duration: available - push, ease: 'power2.inOut' }, time + push);
    }
  }

  const elements = scene.querySelectorAll('.surface :is(.row,.command,.line,.action,.nodes > div,.meter,.metric,.compare > div,.compare-note,.balance > span,.beam,.swatches > div,.release,.idea,.chart > div,.code > div,.playhead)');
  elements.forEach((element, index) => {
    const names = elementBeats[id] ?? [];
    const beat = findBeat(beats, names[index % Math.max(names.length, 1)]) ?? beats[0];
    const time = beat?.start ?? start;
    connectToWord(element, beat, time);
    const bar = element.querySelector('.chart > div > i');
    const playhead = element.matches('.playhead');
    if (bar) {
      timeline.from(bar, { scaleY: .06, transformOrigin: '50% 100%', duration: .36, ease: 'back.out(1.4)' }, time);
    } else if (playhead) {
      timeline.from(element, { x: -140, duration: .44, ease: 'none' }, time);
    } else {
      timeline.fromTo(element, { filter: 'brightness(1) saturate(1)' }, {
        filter: 'brightness(.91) saturate(1.35)', duration: .085, yoyo: true, repeat: 1,
        immediateRender: false, ease: 'power1.inOut',
      }, time);
    }
  });
  if (id === 4 || id === 8) timeline.to(artwork, { x: id === 4 ? 38 : -34, opacity: .8, duration: .115, ease: 'power1.in' }, end - .115);
  if (id === 5 || id === 22) timeline.to(artwork, { scale: .96, duration: .12, ease: 'power2.in' }, end - .12);
  // Release the final graphic as the last word ends.
  if (id === 23) timeline.to(artwork, { opacity: .48, scale: .95, duration: .28, ease: 'power1.in' }, end - .28);
}
for (const item of root.querySelectorAll('[data-reveal-at]')) {
  const at = Number(item.dataset.revealAt);
  connectToWord(item, words.find(word => word.start === at), at);
  timeline.from(item, { opacity: 0, x: -29, duration: .22, ease: 'power2.out' }, at);
  timeline.from(item.querySelector('.icon'), { scale: .66, duration: .31, ease: 'back.out(1.6)' }, at);
}
for (const wipe of root.querySelectorAll('.wipe')) {
  const start = Number(wipe.dataset.start);
  const half = Number(wipe.dataset.duration) / 2;
  const direction = Number(wipe.dataset.direction);
  timeline.fromTo(wipe, { xPercent: 103 * direction }, {
    xPercent: 0, duration: half, ease: 'power2.in', immediateRender: false,
  }, start);
  timeline.to(wipe, { xPercent: -103 * direction, duration: half, ease: 'power2.out' }, start + half);
}
const caption = document.querySelector('#caption');
for (let i = 0; i < words.length; i++) {
  const word = words[i];
  const next = words[i+1];
  timeline.set(caption, { attr: { 'data-word': word.text, 'data-length': word.text.length > 13 ? 'long' : 'regular' } }, word.start);
  if (!next || next.start - word.end > .32) {
    timeline.set(caption, { attr: { 'data-word': '' } }, word.end);
  }
}
window.__timelines = { training: timeline };
