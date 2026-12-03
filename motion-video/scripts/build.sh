#!/usr/bin/env bash
# build.sh — полный цикл: сцена -> кадры -> звук -> финальный MP4 -> автопроверка.
#   build.sh scene.html final.mp4 [--draft] [--nomusic] [--music track.mp3] [--voice voice.wav] [--workers N]
#   --draft   : черновик 540×960 @30 fps (в 4–6 раз быстрее) — для проверки тайминга
#   --nomusic : без синтезированной музыки (только SFX)
#   --music F : своя музыка вместо синтезированной (громкость 35 %, затухание в конце)
#   --voice F : озвучка; музыка и SFX автоматически приглушаются под голос (sidechain)
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCENE="${1:?укажи scene.html}"; OUT="${2:-final.mp4}"; shift 2 || true
DRAFT=""; NOMUSIC=""; MUSIC=""; VOICE=""; WORKERS=""
while [[ $# -gt 0 ]]; do case "$1" in
  --draft) DRAFT="--draft";; --nomusic) NOMUSIC="--nomusic";;
  --music) MUSIC="$2"; NOMUSIC="--nomusic"; shift;; --voice) VOICE="$2"; shift;;
  --workers) WORKERS="--workers $2"; shift;; *) echo "неизвестный флаг $1"; exit 2;; esac; shift; done

B="$(dirname "$OUT")/build"; mkdir -p "$B"
node "$DIR/render.mjs" "$SCENE" "$B/silent.mp4" $DRAFT $WORKERS            # 1. видео + cues.json + layout.json
python3 "$DIR/sfx.py" "$B/silent.cues.json" "$B/mix.wav" $NOMUSIC          # 2. SFX (+ музыка) по cue-листу

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$B/silent.mp4")
IN=(-i "$B/silent.mp4" -i "$B/mix.wav"); FC="[1:a]anull[bed]"; n=2
if [[ -n "$MUSIC" ]]; then
  IN+=(-stream_loop -1 -i "$MUSIC")
  FC="[$n:a]atrim=0:$DUR,volume=0.35,afade=t=out:st=$(awk "BEGIN{print $DUR-1}"):d=1[m];[1:a][m]amix=inputs=2:normalize=0[bed]"; n=$((n+1))
fi
if [[ -n "$VOICE" ]]; then
  IN+=(-i "$VOICE")
  FC="$FC;[$n:a]asplit=2[v1][v2];[bed][v1]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=350[duck];[duck][v2]amix=inputs=2:normalize=0[bed2]"
  FC="$FC;[bed2]anull[a]"
else
  FC="$FC;[bed]anull[a]"
fi
# 3. сведение в WAV, затем двухпроходная нормализация громкости до −14 LUFS (точнее однопроходной на коротких роликах)
ffmpeg -v error -y "${IN[@]}" -filter_complex "$FC" -map "[a]" -ar 48000 -t "$DUR" "$B/premix.wav"
gain() {  # сколько дБ не хватает до −14 LUFS
  ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | python3 -c "import sys,re; I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS', sys.stdin.read())[-1]); print(round(-14-I, 2))"
}
G1=$(gain "$B/premix.wav")
ffmpeg -v error -y -i "$B/premix.wav" -af "volume=${G1}dB,alimiter=limit=0.8:attack=2:release=60:level=false" "$B/norm.wav"
G2=$(gain "$B/norm.wav")   # второй проход компенсирует то, что «съел» лимитер
ffmpeg -v error -y -i "$B/silent.mp4" -i "$B/norm.wav" -map 0:v -map 1:a -c:v copy \
  -af "volume=${G2}dB,aresample=192000,alimiter=limit=0.79:attack=1:release=60:level=false,aresample=48000" \
  -ar 48000 -c:a aac -b:a 192k -t "$DUR" -movflags +faststart "$OUT"
ffmpeg -v error -y -i "$OUT" -vf "fps=2,scale=180:-1,tile=8x4" -frames:v 1 "$B/contact_sheet.jpg"   # 4. лист кадров
python3 "$DIR/qa.py" "$OUT" "$B/silent.layout.json" || true                 # 5. автопроверка
echo "Готово: $OUT  | лист кадров: $B/contact_sheet.jpg | отчёт: ${OUT%.mp4}.qa.json"
