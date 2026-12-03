#!/usr/bin/env python3
"""sfx.py — синтез звукового пакета + музыкальной подложки + микс по cue-листу.
   python3 sfx.py cues.json mix.wav            # микс SFX + музыка
   python3 sfx.py cues.json mix.wav --nomusic  # только SFX
   python3 sfx.py --export ./sounds            # выгрузить весь пакет звуков в WAV
Зависимости: только numpy (+ стандартная библиотека)."""
import json, sys, wave, os
import numpy as np

SR = 48000
rng = np.random.default_rng(7)

# ---------- примитивы ----------
def t_(d): return np.arange(int(SR * d)) / SR
def env_exp(d, k): return np.exp(-k * t_(d))
def env_ad(d, a, shape=2.0):  # атака a (доля), спад до 0
    t = t_(d) / d
    return np.where(t < a, (t / max(a, 1e-6)), np.power(np.clip(1 - (t - a) / (1 - a), 0, 1), shape))
def noise(d): return rng.uniform(-1, 1, int(SR * d))
def sweep(f0, f1, d, curve='exp'):
    t = t_(d)
    f = f0 * (f1 / f0) ** (t / d) if curve == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def onepole_lp(x, fc):   # fc — число или массив частот среза по времени
    fc = np.broadcast_to(np.asarray(fc, float), x.shape)
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s; y[i] = s
    return y
def hp(x, fc): return x - onepole_lp(x, fc)
def bp(x, fc): return hp(onepole_lp(x, fc * 1.6), fc * 0.6)
def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1; return x / m * peak

# ---------- ЗВУКОВОЙ ПАКЕТ (UI / моушн) ----------
def s_click():   # клик мыши/кнопки: щелчок + короткий тон
    d = .05; x = noise(d) * env_exp(d, 400) * .6 + np.sin(2*np.pi*2400*t_(d)) * env_exp(d, 180) * .5
    return norm(hp(x, 800), .8)
def s_tick():    # тик счётчика/скролла
    d = .025; return norm(np.sin(2*np.pi*3200*t_(d)) * env_exp(d, 300) + noise(d) * env_exp(d, 900) * .3, .5)
def s_pop():     # появление элемента (пузырёк вниз)
    d = .12; return norm(sweep(1100, 260, d) * env_exp(d, 30) + noise(d) * env_exp(d, 600) * .15, .8)
def s_bubble():  # пузырёк вверх
    d = .1; return norm(sweep(300, 1200, d) * env_ad(d, .05, 1.5), .7)
def s_whoosh(d=.45):  # проброс воздуха: шум с движущимся фильтром
    t = t_(d) / d; fc = 300 + 5000 * np.sin(np.pi * t) ** 2
    return norm(onepole_lp(noise(d), fc) * env_ad(d, .55, 2.5), .8)
def s_swish(): return s_whoosh(.22)
def s_swipe():   # серия коротких пробросов (для полос)
    out = np.zeros(int(SR * .5))
    for i in range(4):
        w = s_whoosh(.18) * (1 - i * .15); o = int(SR * i * .045); out[o:o+len(w)] += w
    return norm(out, .8)
def s_riser(d=1.0):  # нарастание перед ударом
    t = t_(d) / d; n = onepole_lp(noise(d), 500 + 9000 * t ** 2) * t ** 2
    tone = sweep(200, 1600, d) * t ** 3 * .3
    return norm(n + tone, .7)
def s_impact():  # удар/бум на переходе
    d = .9; sub = sweep(90, 38, d) * env_exp(d, 5); crack = hp(noise(d), 2000) * env_exp(d, 40) * .4
    return norm(np.tanh(2.2 * (sub + crack)), .95)
def s_thud():
    d = .3; return norm(sweep(140, 50, d) * env_exp(d, 18) + onepole_lp(noise(d), 400) * env_exp(d, 30) * .5, .9)
def s_type():    # клавиша клавиатуры
    d = .04; x = bp(noise(d), 2500 + rng.uniform(-600, 600)) * env_exp(d, 220)
    return norm(x + np.sin(2*np.pi*180*t_(d)) * env_exp(d, 120) * .3, .5)
def s_ding():    # успех/уведомление
    d = .9; t = t_(d)
    x = (np.sin(2*np.pi*1318.5*t) + .6*np.sin(2*np.pi*1975.5*t) + .3*np.sin(2*np.pi*2637*t)) * env_exp(d, 6)
    return norm(x * env_ad(d, .005, 1), .6)
def s_glitch():  # цифровой сбой
    d = .3; x = np.zeros(int(SR*d)); pos = 0
    while pos < len(x):
        L = int(SR * rng.uniform(.005, .03)); f = rng.choice([80, 220, 880, 1760, 3500])
        seg = np.sign(np.sin(2*np.pi*f*np.arange(L)/SR)) * rng.uniform(.2, 1); x[pos:pos+L] = seg[:len(x)-pos]; pos += L
    return norm(x * env_ad(d, .02, 1), .5)
def s_shimmer(): # блеск/свечение
    d = 1.2; t = t_(d); x = sum(np.sin(2*np.pi*f*t + rng.uniform(0, 6)) for f in [2093, 2637, 3136, 4186]) * env_ad(d, .3, 2)
    return norm(x * (0.6 + 0.4*np.sin(2*np.pi*14*t)), .4)
def s_reverse(): # «засасывание» (реверс-удар)
    return norm(s_impact()[::-1][-int(SR*.6):] * np.linspace(0, 1, int(SR*.6)) ** 2, .7)

PACK = dict(click=s_click, tick=s_tick, pop=s_pop, bubble=s_bubble, whoosh=s_whoosh, swish=s_swish,
            swipe=s_swipe, riser=s_riser, impact=s_impact, thud=s_thud, type=s_type, ding=s_ding,
            glitch=s_glitch, shimmer=s_shimmer, reverse=s_reverse)

# ---------- МУЗЫКАЛЬНАЯ ПОДЛОЖКА (минимал-тек / лоу-фай пульс) ----------
def music(dur, bpm=118):
    n = int(SR * dur); L = np.zeros(n); R = np.zeros(n); beat = 60 / bpm
    def place(buf, sig, t, g=1.0):
        i = int(t * SR); j = min(n, i + len(sig))
        if i < n: buf[i:j] += sig[:j-i] * g
    kick = norm(sweep(150, 45, .35) * env_exp(.35, 9), 1)
    hat = norm(hp(noise(.05), 7000) * env_exp(.05, 90), 1)
    clap = norm(bp(noise(.18), 1500) * env_exp(.18, 22), 1)
    chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 66]]  # Am7 Fmaj7 Cmaj7 G(#11)
    midi = lambda m: 440 * 2 ** ((m - 69) / 12)
    bar = beat * 4; t = 0.0; k = 0
    duck = np.ones(n)
    while t < dur:
        ch = chords[k % 4]; d = min(bar, dur - t); tt = t_(d)
        pad = sum(np.sin(2*np.pi*midi(m)*tt*(1+det)) for m in ch for det in (-.003, .003)) / 8
        pad = onepole_lp(pad, 1800) * env_ad(d, .15, .6)
        place(L, pad, t, .5); place(R, pad, t, .5)
        bass = np.tanh(2*np.sin(2*np.pi*midi(ch[0]-24)*tt)) * env_ad(d, .02, .8) * .5
        place(L, bass, t); place(R, bass, t)
        for b in range(4):
            bt = t + b * beat
            place(L, kick, bt, .9); place(R, kick, bt, .9)
            i = int(bt*SR); duck[i:i+int(SR*.25)] = np.minimum(duck[i:i+int(SR*.25)], np.linspace(.35, 1, len(duck[i:i+int(SR*.25)])))
            place(L, hat, bt + beat/2, .25); place(R, hat, bt + beat/2 + .003, .25)
            if b in (1, 3): place(L, clap, bt, .35); place(R, clap, bt, .35)
        t += bar; k += 1
    fade = np.minimum(1, np.minimum(np.arange(n) / (SR*.3), (n - np.arange(n)) / (SR*.8)))
    return L * duck * fade, R * duck * fade

# ---------- МИКС ----------
def write_wav(path, L, R):
    x = np.stack([L, R], 1); x = np.tanh(x * 1.1) / np.tanh(1.1)   # мягкий лимитер
    x = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.tobytes())

def mix(cue_path, out, with_music=True):
    data = json.load(open(cue_path)); dur = data['duration']; n = int(SR * dur) + SR
    L = np.zeros(n); R = np.zeros(n); cache = {}
    for c in data['cues']:
        name = c['name']
        if name not in PACK: print('нет звука', name); continue
        if name not in cache or name in ('type', 'glitch'): cache[name] = PACK[name]()
        s = cache[name] * c.get('gain', 1) * .55; pan = c.get('pan', 0)
        i = int(c['t'] * SR); j = min(n, i + len(s))
        L[i:j] += s[:j-i] * np.sqrt((1 - pan) / 2) * 1.414; R[i:j] += s[:j-i] * np.sqrt((1 + pan) / 2) * 1.414
    if with_music:
        mL, mR = music(dur, data.get('bpm') or 118)
        L[:len(mL)] += mL * .45; R[:len(mR)] += mR * .45
    write_wav(out, L[:int(SR*dur)], R[:int(SR*dur)])
    print('микс:', out)

if __name__ == '__main__':
    if sys.argv[1] == '--export':
        d = sys.argv[2]; os.makedirs(d, exist_ok=True)
        for k, f in PACK.items(): s = f(); write_wav(os.path.join(d, k + '.wav'), s, s)
        mL, mR = music(16); write_wav(os.path.join(d, 'music_bed.wav'), mL, mR)
        print('пакет звуков выгружен в', d)
    else:
        mix(sys.argv[1], sys.argv[2], '--nomusic' not in sys.argv)
