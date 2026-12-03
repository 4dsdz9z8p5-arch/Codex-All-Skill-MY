# Creative Studio techniques

Adapted from the supplied `CREATIVE_STUDIO_PROMPT.md`. Apply the techniques that fit the requested medium, project, and audience.

## Composition and content

- State in one sentence what the audience should understand and what they should be able to do. Order sections or scenes around that goal.
- Give each screen or scene a clear focal point. Show relationships with a useful visual such as a scale, chart, diagram, or working interface. Use real project data when available. Clearly label sample values and disclose them at delivery.
- Keep typography, colors, and spacing consistent across related assets. If an artifact combines a page, a graphic, and motion, reuse the project's design tokens and source assets where appropriate.

## Web artifacts

- Use flexible layouts, keep essential content in normal document flow, and inspect any positioned decoration on narrow screens. Use project viewport targets or start at 390, 768, and 1440 CSS pixels.
- Exercise the primary flow, visible keyboard focus, and relevant error or empty states. Inspect the console and check for horizontal overflow, clipped or overlapping text, and missing assets.
- Keep essential content visible with reduced motion and verify it in the browser. Where JavaScript is optional, make content visible before scripts run. After an animated counter finishes, display its exact target value.
- Inspect rendered screenshots for hierarchy, alignment, legibility, and focus. Correct defects and repeat the affected checks.

## Graphics and motion

- For graphics, set the requested aspect ratio and check important content at presentation size. Inspect safe margins, text contrast, and cropping. For a requested raster export, verify the exported dimensions and transparency when applicable.
- For motion, outline each scene by time, focal element, action, and transition. For a video export, use the project's renderer or the relevant Codex video workflow. When implementing frame-based animation, compute motion from timeline time and seed any variation that must reproduce across renders.
- Render a draft when practical. Inspect representative frames and transitions for clipped text, blank frames, and enough time to read. For video with audio, review synchronization and levels against the delivery target.
