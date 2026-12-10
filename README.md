# MemeForge

A quick, snappy image editor for Windows, built for making memes. Import or paste a few
images, cut them out, tweak their colors, slap on some text, and copy the result straight
into Discord.

No subscription, no accounts, no AI-generated images, no network.

> **Status:** M0 (scaffold). See [`docs/SPEC.md`](docs/SPEC.md) for the plan and milestones.

## Planned for the MVP

- Files panel, layers, wheel zoom and pan
- **Scissors**: click points around something; the inside is kept, the outside is hidden (non-destructive)
- Brush and eraser
- Color adjustments: saturation (black & white), hue, brightness, contrast
- Meme text with outlines, top/bottom caption presets
- Deep-fry, JPEG-ify and posterize filters
- Paste with Ctrl+V; copy the finished meme with Ctrl+Shift+C

## Built agentically

This project is built mostly by AI coding agents, under a human-owned process:
feature branches → `dev` → `main`, where every feature must bring manual QA tasks and every
release must have them all checked off. See [`docs/WORKFLOW.md`](docs/WORKFLOW.md) and
[`CLAUDE.md`](CLAUDE.md).

## Development

Requires Node 22 and Rust (stable).

```bash
npm ci
npm run dev          # browser build on http://localhost:1420
npm run tauri dev    # desktop window
npm test && npm run e2e
```

Windows installers are built by CI: pre-releases from `dev`, releases from `main`.
