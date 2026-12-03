---
name: codex-artifacts
description: Use when the user asks for an artifact or Claude Artifacts-style output in Codex, including a standalone HTML demo, interactive tool, SVG diagram, or Markdown document they want to open, download, or revise in chat. Also use when the user invokes $codex-artifacts or asks to create, edit, or preview an "артефакт".
---

# Codex Artifacts

Create a usable file in the workspace so the user can open it, download it, or ask Codex to revise it in place.

## Choose a format

Honor the requested format and use the project's conventions. Otherwise, choose the simplest format that delivers the result.

| Request | Default |
| --- | --- |
| Interactive tool, visualization, or demo | Standalone HTML with inline CSS and JavaScript |
| Diagram or vector artwork requested as SVG | Standalone SVG with a viewBox |
| Document, guide, or report requested as an artifact | Markdown with semantic headings and relative links |

For simple HTML artifacts, prefer native controls, responsive layout, and local inputs. Keep the file usable offline when the feature allows it. For larger apps, use the project's existing stack or the requested framework. Keep dependencies and assets with the project as appropriate.

## Design and visual QA

For visual artifacts, identify what the audience should understand or do. Choose a clear focal point and read [Creative Studio techniques](references/creative-studio.md) for the applicable medium. Use the project's available tools to inspect the rendered result, correct visible issues, and repeat affected checks. Note consequential assumptions, sample content, and checks performed when handing off the file.

## Create or revise

1. Locate the artifact named by the user. On follow-up edits, read the current file, preserve unrelated content and behavior, and use the same path. Create a separate version when requested.
2. For a new artifact, use the requested path or the project's existing convention. Otherwise save it under `artifacts/<descriptive-name>.<ext>` relative to the project root. If the path is already taken by unrelated work, pick a distinct name.
3. Save a complete artifact. For a web demo, implement every visible control and use accessible labels and keyboard-operable controls. Use the user's language for visible copy.
4. Verify the saved result in the available environment. For interactive HTML, exercise the requested flows in a browser when available and check for page errors. For SVG, parse the file and inspect the render when available. For Markdown, read back the file and check local references. Report the checks actually performed.
5. Link the artifact in the reply with an absolute workspace path. For a browser-ready artifact, offer an available preview and open it when the user asks. Use the environment's preview workflow. On Codex Cloud, use an authenticated preview for the user and serve only the artifact and its assets. Use the project's supported deployment workflow when the user requests publication. When preview tooling is unavailable, give the file link and explain how to open the downloaded file locally.

## Example request

“$codex-artifacts Сделай интерактивный таймер. Добавь запуск, паузу и сброс. Не публикуй.”

Save `artifacts/timer.html`, exercise the three controls, and return the file link with the available preview option. If the user later asks for presets, update `artifacts/timer.html` and check that all original controls still work.
