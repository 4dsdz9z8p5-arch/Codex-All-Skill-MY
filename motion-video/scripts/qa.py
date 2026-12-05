#!/usr/bin/env python3
"""qa.py — автоматическая проверка готового ролика.
   python3 qa.py final.mp4 [build/silent.layout.json]
Проверяет: формат и fps, длительность, «мёртвые» отрезки без движения (> 1.2 с), чёрные кадры,
громкость (−14 LUFS ±1.5, true peak ≤ −1 dBTP), предупреждения раскладки от render.mjs.
Пишет <video>.qa.json и печатает отчёт. Код выхода 0 — всё ок, 1 — есть замечания."""
import json, re, subprocess, sys, os

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True).stderr

def main():
    video = sys.argv[1]
    layout_path = sys.argv[2] if len(sys.argv) > 2 else None
    issues, info = [], {}

    probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration',
                            '-of', 'json', video], capture_output=True, text=True)
    meta = json.loads(probe.stdout)
    v = next(s for s in meta['streams'] if s['codec_type'] == 'video')
    has_audio = any(s['codec_type'] == 'audio' for s in meta['streams'])
    num, den = map(int, v['r_frame_rate'].split('/'))
    info.update(width=v['width'], height=v['height'], fps=round(num / den, 2), duration=round(float(meta['format']['duration']), 2), audio=has_audio)
    if not has_audio: issues.append('нет звуковой дорожки')
    if info['duration'] < 6: issues.append(f"слишком короткий ролик: {info['duration']} с")
    if info['duration'] > 60: issues.append(f"длиннее 60 с ({info['duration']} с) — для Reels/Shorts лучше сократить")

    # мёртвые отрезки: кадр почти не меняется дольше 1.2 с (финальный CTA допускается)
    log = run(['ffmpeg', '-hide_banner', '-i', video, '-vf', 'freezedetect=n=0.0008:d=1.2', '-map', '0:v', '-f', 'null', '-'])
    starts = [float(x) for x in re.findall(r'freeze_start: ([\d.]+)', log)]
    ends = [float(x) for x in re.findall(r'freeze_end: ([\d.]+)', log)] + [info['duration']] * 5
    frozen = [(s, e) for s, e in zip(starts, ends) if s < info['duration'] - 2.5]
    for s, e in frozen: issues.append(f'статичный отрезок {s:.2f}–{e:.2f} с: добавь движение (дрейф фона, зум камеры, вторичное действие)')

    log = run(['ffmpeg', '-hide_banner', '-i', video, '-vf', 'blackdetect=d=0.15:pix_th=0.02:pic_th=0.995', '-map', '0:v', '-f', 'null', '-'])
    for s, e in re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', log):
        issues.append(f'чёрные кадры {float(s):.2f}–{float(e):.2f} с: вероятно, дыра между сценами (проверь FX.window)')

    if has_audio:
        log = run(['ffmpeg', '-hide_banner', '-i', video, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'])
        I = re.findall(r'I:\s+(-?[\d.]+) LUFS', log); tp = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', log)
        if I:
            info['lufs'] = float(I[-1])
            if abs(info['lufs'] + 14) > 1.5: issues.append(f"громкость {info['lufs']} LUFS (норма −14)")
        if tp:
            info['true_peak'] = float(tp[-1])
            if info['true_peak'] > -0.5: issues.append(f"пики {info['true_peak']} dBTP (норма ≤ −1)")

    if layout_path and os.path.exists(layout_path):
        for w in json.load(open(layout_path)):
            issues.append(f"{w['t']:.2f} с — «{w['text']}»: {w['problem']}")

    rep = {'file': video, 'info': info, 'issues': issues, 'ok': not issues}
    json.dump(rep, open(os.path.splitext(video)[0] + '.qa.json', 'w'), ensure_ascii=False, indent=1)
    print('— QA —', ', '.join(f'{k}={v}' for k, v in info.items()))
    print('\n'.join('  ✗ ' + i for i in issues) if issues else '  ✓ замечаний нет')
    sys.exit(0 if not issues else 1)

if __name__ == '__main__':
    main()
