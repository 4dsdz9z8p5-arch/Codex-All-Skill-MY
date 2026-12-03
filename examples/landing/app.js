const time = document.querySelector('#time');
const toggle = document.querySelector('#toggle');
const reset = document.querySelector('#reset');
const revise = document.querySelector('#revise');
const version = document.querySelector('#version');
const copy = document.querySelector('#copy');
const copyStatus = document.querySelector('#copy-status');

let duration = 25 * 60_000;
let remaining = duration;
let deadline = null;
let ticker = null;

function drawTime() {
  const seconds = Math.ceil(remaining / 1000);
  const minutesLabel = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secondsLabel = String(seconds % 60).padStart(2, '0');
  time.textContent = minutesLabel + ':' + secondsLabel;
}

function stopTimer() {
  clearInterval(ticker);
  ticker = null;
  deadline = null;
}

function resetTimer() {
  stopTimer();
  remaining = duration;
  toggle.textContent = 'Запустить';
  drawTime();
}

function tick() {
  remaining = Math.max(0, deadline - Date.now());
  drawTime();
  if (remaining === 0) {
    stopTimer();
    toggle.textContent = 'Запустить снова';
  }
}

toggle.addEventListener('click', () => {
  if (deadline !== null) {
    tick();
    stopTimer();
    if (remaining > 0) toggle.textContent = 'Продолжить';
    return;
  }
  if (remaining === 0) remaining = duration;
  deadline = Date.now() + remaining;
  toggle.textContent = 'Пауза';
  tick();
  if (deadline !== null) ticker = setInterval(tick, 100);
});

reset.addEventListener('click', resetTimer);

revise.addEventListener('click', () => {
  const short = revise.getAttribute('aria-pressed') === 'false';
  duration = (short ? 5 : 25) * 60_000;
  revise.setAttribute('aria-pressed', String(short));
  revise.textContent = short ? 'Вернуть таймер на 25 минут' : 'Сделать таймер на 5 минут';
  version.textContent = short ? 'Версия 2' : 'Версия 1';
  resetTimer();
});

copy.addEventListener('click', async () => {
  const prompt = document.querySelector('#example-prompt');
  try {
    await navigator.clipboard.writeText(prompt.textContent.trim());
    copyStatus.textContent = 'Запрос скопирован.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(prompt);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent = 'Запрос выделен. Скопируйте его с клавиатуры.';
  }
});
