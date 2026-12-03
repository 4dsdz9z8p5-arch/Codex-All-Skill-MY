const playerAudio = document.querySelector('#player-audio');
const playerStatus = document.querySelector('#player-status');
const playerClips = Array.from(root.querySelectorAll('.scene,.wipe'), element => {
  const start = Number(element.dataset.start);
  return { element, start, end: start + Number(element.dataset.duration) };
});
const playerTargets = [...root.querySelectorAll('[data-interact-at]')];
const runtimeDuration = Number(root.dataset.duration);
let playbackFrame;

function drawPlayer() {
  const time = Math.min(playerAudio.currentTime, runtimeDuration - 1 / 60);
  for (const clip of playerClips) {
    clip.element.hidden = time < clip.start || time >= clip.end;
  }
  timeline.totalTime(time, false);
  for (const element of playerTargets) {
    if (!element.hasAttribute('data-reveal-at')) continue;
    const visible = time >= Number(element.dataset.revealAt);
    element.tabIndex = visible ? 0 : -1;
    element.setAttribute('aria-hidden', String(!visible));
  }
  if (!playerAudio.paused && playbackFrame === undefined) {
    playbackFrame = requestAnimationFrame(() => {
      playbackFrame = undefined;
      drawPlayer();
    });
  }
}

function syncPlayerSize() {
  const height = Math.max(220, window.innerHeight - 106);
  const width = Math.max(160, window.innerWidth - 24);
  root.parentElement.style.setProperty('--player-scale', Math.min(1, width / 1000, height / 1400));
}

function goToWord(element) {
  const time = Number(element.dataset.interactAt);
  playerAudio.currentTime = time;
  playerStatus.value = `${time.toFixed(2)} s · ${element.dataset.interactWord}`;
  drawPlayer();
  playerAudio.play().catch(() => {});
}

for (const element of playerTargets) {
  element.tabIndex = 0;
  element.setAttribute('role', 'button');
  element.addEventListener('click', () => goToWord(element));
  element.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    goToWord(element);
  });
}
for (const event of ['play', 'pause', 'seeked', 'ended', 'loadedmetadata']) {
  playerAudio.addEventListener(event, drawPlayer);
}
window.addEventListener('resize', syncPlayerSize);
syncPlayerSize();
drawPlayer();
