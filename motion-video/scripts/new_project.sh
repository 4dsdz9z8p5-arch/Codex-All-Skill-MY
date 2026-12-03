#!/usr/bin/env bash
# new_project.sh — создать папку ролика из шаблона: scene.html + свежие копии движка.
#   new_project.sh ./my-video
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
P="${1:?укажи папку проекта}"
mkdir -p "$P/assets"
cp "$DIR/motion.js" "$DIR/fx.js" "$DIR/art.js" "$P/"
[[ -f "$P/scene.html" ]] || cp "$DIR/../assets/templates/scene.html" "$P/scene.html"
echo "Проект: $P"
echo "  1) правь $P/scene.html (стили → сцены → таймлайн)"
echo "  2) черновик:  $DIR/build.sh $P/scene.html $P/final.mp4 --draft"
echo "  3) финал:     $DIR/build.sh $P/scene.html $P/final.mp4"
