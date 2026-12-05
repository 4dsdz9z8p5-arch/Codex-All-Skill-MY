# Моушен, видео и графика

1. Разбей озвучку на смысловые фразы. Привяжи к одному таймлайну слова, титры, смену сцен, графику и звуковые акценты.
2. Меняй кадры на смысловых паузах. При перечислении держи одну сцену и открывай каждый пункт в момент произнесения. Меняй фон вместе со сценой, где это помогает разделить эпизоды.
3. Для пословных субтитров используй таймкоды отдельных слов. Подбирай гарнитуру по референсу и проверяй читаемость. Привязывай звук к конкретному событию. Для движения используй back или spring, fade, slide, zoom, bounce или wipe по характеру сцены. Камеру веди плавно.
4. В MP4 синхронизируй появление графиков и таблиц с озвучкой. Для кликабельных элементов отдавай отдельную веб-версию.
5. Проверь черновик, лист кадров, синхронизацию, безопасные поля, громкость и итоговый файл.

[Подробности из архива](reference.md) · [Четыре визуальных референса](graphics/references/)

## Графика

[Обложки, SVG-иллюстрации и экспорт изображений](graphics/README.md) подходят для титульных кадров, вставок и превью.

## Движок под задачу

- Для Remotion используй [Motion Design от LottieFiles](https://github.com/LottieFiles/motion-design-skill/blob/d77a9fc8cb371cab1ba5420df5bfd232cd14c9bb/skills/motion-design/SKILL.md) для тайминга и хореографии, затем [Remotion Markup](https://github.com/remotion-dev/remotion/blob/584bea10a1fcc0689e614fc21b1504f5193ae5d1/packages/skills/skills/remotion-markup/SKILL.md) для композиции. Звуки выбирай в [каталоге Wyzowl](../assets/sfx-kit/catalogue.md) и ставь по `sync.at`.
- Для HTML-таймлайна из архива создай сцену из шаблона. Он использует Playwright и FFmpeg для рендера и Python для звука.

```bash
bash motion-video/scripts/new_project.sh ./output/video
bash motion-video/scripts/build.sh ./output/video/scene.html ./output/video/final.mp4 --draft
```
