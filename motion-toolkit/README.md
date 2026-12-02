# Motion toolkit

Remotion, React, GSAP, Anime.js, Three.js, Manim и FFmpeg. JavaScript-версии зафиксированы в package-lock.json; Manim — в Dockerfile.

## Воспроизводимая установка

В каталоге `motion-toolkit` выполните:

```sh
docker build -t motion-toolkit .
docker run --rm -v "$PWD:/work" -w /work motion-toolkit manim -ql examples/demo.py Demo
```

Результат находится в `media/videos/demo/480p15/Demo.mp4`. Для доступа к npm-пакетам на хосте выполните `npm ci`; Python-зависимости для Manim требуют Cairo, Pango и компилятор. Docker-образ устанавливает их самостоятельно. Для сохранения результатов монтируйте рабочую папку, как в примере. При следующей сессии подключите этот репозиторий и заново соберите образ, если он ещё не создан. Доступность Docker и сети зависит от окружения.

Remotion CLI: `npx remotion`; для рендера в контейнере используйте Chromium по пути `/usr/bin/chromium` и параметры, подходящие текущей среде. FFmpeg: `ffmpeg -version`.
