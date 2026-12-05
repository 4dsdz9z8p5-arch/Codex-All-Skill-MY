# Графика и обложки

Начни с главного объекта и масштаба, затем настрой фон, типографику и акцент. [Библиотека иллюстраций](../../shared/scripts/art.js) содержит SVG и HTML-примитивы. Подробности и примеры есть в [исходных рекомендациях](reference.md).

```bash
mkdir -p ./output/poster
cp motion-video/graphics/assets/templates/poster.html shared/scripts/art.js ./output/poster/
node motion-video/graphics/scripts/snap.mjs ./output/poster/poster.html ./output/poster/poster.png --w 1080 --h 1350 --scale 1
```
