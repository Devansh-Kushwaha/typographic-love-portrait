# In Every Language — Typographic Portrait

An interactive, zero-dependency web app that turns `"I love you"` across 60 world languages and scripts into a high-resolution chiaroscuro typographic portrait — featuring a synchronized 6-stage `for-her.ts` story animation, interactive zoom/glow lens, live word & code customization, and PNG / WebM / standalone Gift HTML export.

---

## Features

- **60 Authentic Languages & Scripts** (`languages.js`): Renders `"I love you"` across Latin, Devanagari, Gujarati, Bengali, Tamil, Telugu, Malayalam, Kannada, Japanese, Korean, Chinese, Arabic, Persian, Hebrew, Cyrillic, Greek, Thai, Georgian, Armenian, and more.
- **Word-Carving Typographic Engine** (`engine.js`): Renders thousands of crisp phrases with true-color warm lighting, a feathered color-matched touch/hover glow lens, and `O(log n)` hover lookup showing the language and translation under your cursor.
- **Left-Hand Word Studio & LLM Prompt** (**Words** button):
  - Paste or edit plain words (one per line), `Label | Translation` pairs, or a JSON array from any LLM.
  - Built-in **Copy Prompt** box lets you generate translations for any custom word or phrase in ChatGPT, Gemini, or Claude and paste them straight into the portrait.
- **Customize & Export Drawer** (**Customize** button):
  - **Upload Photo** (drag & drop or browse — processed 100% locally in your browser, never uploaded).
  - Switch color moods (**Sepia**, **Rose Gold**, **Moonlight**, **Emerald**).
  - Edit every video caption (2-line opening italic line, center glow text, stage captions, 2-line subtitle, code filename, watermark, and all 6 `.ts` code lines — or double-click the `.ts` card directly).
  - Tune **Contrast**, **Brightness**, **Glow Strength**, and **Number of Words** (`800`–`24,000`; fewer words = larger text size).
  - Export a **1080×1920 PNG poster**, **record a 9:16 `.webm` video** of the full sequence, or **download a self-contained Gift `.html`** with your photo and words embedded.

---

## Quick Start

### Option 1: Local HTTP Server (Recommended — enables Gift HTML export)
```bash
python -m http.server 8765 --bind 127.0.0.1
```
Then open `http://127.0.0.1:8765/` in your browser.

### Option 2: Open Directly
Double-click `index.html` to open it in any modern browser. *(The built-in sample portrait is embedded as a data URI in `sample-portrait.js` so it works without a server; only the "Download Gift Link (.html)" bundler requires `http://`.)*

---

## Controls

| Action | Control |
| --- | --- |
| Reveal language & translation | Move mouse / touch over portrait |
| Zoom in / out | Mouse wheel, `+` / `−`, or double-click |
| Pan when zoomed | Click & drag |
| Jump to story stage | Click dots on right edge of canvas |
| Play / Pause | `Space` or bottom play button |
| Replay animation | `R` or **Replay** button |
| Edit `.ts` code lines | Double-click `.ts` card or open **Customize** |
| Close open panels | `Esc` |

---

## Project Structure

- `index.html` — Layout, 9:16 stage, left **Words** column, and right **Customize & Export** drawer
- `styles.css` — Themes, typography, responsive 9:16 / Full view, and dark glassmorphism UI
- `languages.js` — 60 `"I love you"` translations (`LOVE_LANGUAGES`)
- `sample-portrait.js` — Embedded sample chiaroscuro portrait data URI + curated focal points
- `engine.js` — High-res typographic mosaic renderer, shadow-carving luminance morph, and feathered glow lens
- `app.js` — 6-stage animation timeline, live `.ts` typing, Word Studio parser, and PNG / WebM / Gift HTML exporters
- `assets/sample-portrait.jpg` — Original sample portrait image
