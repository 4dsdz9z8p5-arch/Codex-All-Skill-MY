# Codex-All-Skill-

## Навыки для моушена

Codex обнаруживает [`$remotion-markup`](packages/skills/skills/remotion-markup/SKILL.md) через [`.agents/skills`](.agents/skills). Используйте его для моушена в Remotion, в том числе для анимации текста, движения отдельных букв и визуальных эффектов.

В репозитории сохранены справочные файлы этого навыка из [Remotion 584bea1](https://github.com/remotion-dev/remotion/tree/584bea10a1fcc0689e614fc21b1504f5193ae5d1/packages/skills/skills/remotion-markup). Ссылки на внешние разделы ведут к той же версии на GitHub. См. [лицензию Remotion](packages/REMOTION-LICENSE.md).

[`$motion-design`](packages/motion-design/SKILL.md) от LottieFiles дополняет Remotion правилами тайминга, easing и хореографии. Исходники взяты из [LottieFiles/motion-design-skill, коммит `d77a9fc`](https://github.com/LottieFiles/motion-design-skill/tree/d77a9fc8cb371cab1ba5420df5bfd232cd14c9bb/skills/motion-design), на который ссылается [карточка Open Design](https://open-design.ai/ru/skills/motion-design/). См. [лицензию MIT](packages/motion-design/LICENSE).

## Библиотека звуков

[Wyzowl SFX Kit](assets/sfx-kit/README.md) содержит 320 звуковых эффектов в WAV (48 кГц, 24 бита) под [CC0 1.0](assets/sfx-kit/LICENSE). Полный набор сохранён из [коммита `92780e7`](https://github.com/wyzowl/sfx-kit/tree/92780e7ab0cdfb557497a988089c47f46e8c7412). Для выбора и синхронизации используйте [каталог](assets/sfx-kit/catalogue.md), [инструкцию](assets/sfx-kit/GUIDE.md) и [метаданные](assets/sfx-kit/sounds.json).

## Codex Artifacts и Creative Studio

- [Навык Codex Artifacts](.agents/skills/codex-artifacts/SKILL.md) для HTML, SVG и Markdown.
- [Правила проекта](AGENTS.md) для поиска по репозиторию, плана до правок, облачных проверок, монтажа, озвучки и субтитров.
- [Памятка Creative Studio](.agents/skills/codex-artifacts/references/creative-studio.md) и [исходный материал](docs/references/CREATIVE_STUDIO_PROMPT.md).

## Готовые примеры

| Материал | Файлы |
| --- | --- |
| Лендинг Codex Artifacts | [HTML](examples/landing/index.html), [приватный сайт](https://codex-artifacts-studio.lemonyowlet16384.chatgpt.site) |
| Промо Codex Artifacts, 20 секунд | [MP4](examples/promo/codex-artifacts-20s.mp4), [композиция](examples/promo/index.html) |
| Training Codex, 5:7, 60 кадр/с | [MP4](examples/training/codex-training-final-5x7-60fps.mp4), [плеер](examples/training/player/codex-training-interactive.html), [композиция](examples/training/index.html) |
| Графика для предпросмотра в Ads Manager | [Квадратная обложка](examples/training/ads-cover.png) |

Открой HTML-плеер в браузере или загрузи его локально с GitHub. Экспорт можно повторить из папки композиции командой `npx hyperframes@0.10.10 render --fps 60 --output training-codex.mp4` для Training Codex или с `--fps 30` для промо.

## Настройка Codex

Открой репозиторий как доверенный проект Codex. [Настройки проекта](.codex/config.toml) задают модель `gpt-5.6-sol`, окно контекста в 1 000 000 токенов и порог автосжатия в 900 000. Фактические лимиты зависят от модели и среды.

[Caveman](.agents/skills/caveman/SKILL.md) применяется к ответам по правилу в `AGENTS.md`. Источник навыка и лицензионных файлов доступен в [Caveman 41d4d9a](https://github.com/juliusbrussee/caveman/tree/41d4d9afb04a62a4ced3285326998b44895493b1).

Установи Codebase Memory MCP из [выпусков проекта](https://github.com/DeusData/codebase-memory-mcp/releases) и добавь исполняемый файл `codebase-memory-mcp` в `PATH`. Параметр установщика `--skip-config` оставит подключение за конфигурацией проекта. После перезапуска Codex проверь подключение через `/mcp`, затем проиндексируй репозиторий. Для запуска сервера среде нужен доступ к локальному сокету.
