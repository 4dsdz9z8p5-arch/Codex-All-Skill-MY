#!/usr/bin/env bash
# new_site.sh — создать папку сайта из шаблона лендинга: index.html + art.js.
#   new_site.sh ./my-site
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
P="${1:?укажи папку сайта}"
mkdir -p "$P/img"
cp "$DIR/art.js" "$P/"
[[ -f "$P/index.html" ]] || cp "$DIR/../assets/templates/site/index.html" "$P/index.html"
echo "Сайт: $P"
echo "  1) правь $P/index.html (токены → секции → контент → иллюстрации)"
echo "  2) проверка:  node $DIR/site_check.mjs $P/index.html $P/check"
echo "  3) локально:  npx serve $P   (или python3 -m http.server -d $P 8000)"
echo "  4) OG-картинка: node $DIR/snap.mjs $P/og.html $P/og.png --w 1200 --h 630 --scale 1"
