#!/usr/bin/env bash
# check_env.sh — проверить, что всё нужное установлено; печатает версии и что доустановить.
ok=1
chk() { if command -v "$1" >/dev/null 2>&1; then printf "  ✓ %-10s %s\n" "$1" "$($2 2>&1 | head -1)"; else printf "  ✗ %-10s не найден — %s\n" "$1" "$3"; ok=0; fi; }
echo "Инструменты:"
chk ffmpeg  "ffmpeg -version"  "apt install ffmpeg | brew install ffmpeg | winget install Gyan.FFmpeg"
chk ffprobe "ffprobe -version" "входит в ffmpeg"
chk node    "node -v"          "Node.js 18+ (рекомендуется 22): https://nodejs.org"
chk python3 "python3 -V"       "Python 3.10+"
python3 -c "import numpy; print('  ✓ numpy     ', numpy.__version__)" 2>/dev/null || { echo "  ✗ numpy      pip install numpy"; ok=0; }
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
node --input-type=module -e "
import { createRequire } from 'node:module'; import path from 'node:path';
let pw; for (const b of ['$DIR/x.js', path.join(process.cwd(),'x.js')]) { try { pw = createRequire(b)('playwright'); break; } catch {} }
if (!pw) { console.log('  ✗ playwright не найден — npm install playwright && npx playwright install chromium'); process.exit(1); }
const b = await pw.chromium.launch(); console.log('  ✓ chromium  ', b.version()); await b.close();
" || ok=0
echo "Шрифты:"
for f in "Inter Display" "Inter" "JetBrains Mono" "Noto Color Emoji"; do
  if fc-list 2>/dev/null | grep -qi "$f"; then echo "  ✓ $f"; else echo "  ~ $f не установлен (будет запасной шрифт) — см. references/setup.md"; fi
done
[[ $ok == 1 ]] && echo "Готово к работе." || { echo "Доустанови отмеченное ✗ (references/setup.md)."; exit 1; }
