<p align="center">
  <img src="images/banner.png" alt="ResearchCanvas" width="100%"/>
</p>

<p align="center">
  <strong>Collect what you read. Connect what you think.</strong><br/>
  A Chrome extension that turns web pages, PDFs, and academic papers into cards on a visual canvas you can draw relations between.
</p>

<p align="center">
  <a href="README.ja.md">日本語</a> ·
  <a href="PRIVACY_POLICY.md">Privacy</a> ·
  <a href="LICENSE">License (MIT)</a>
</p>

---

## What it is

If your tab bar is a graveyard of half-read sources and your notes don't connect back to where you found them, **ResearchCanvas** is for you.

It's a **local-first** Chrome extension that lets you:

- **Save** any web page, PDF, or paper as a card with one click (or right-click → *Save to ResearchCanvas*).
- **Auto-recognize papers** — when a saved page contains a DOI, it pulls title, authors, journal, year, and citation count from Semantic Scholar.
- **Arrange** cards on a freeform canvas — drag, group, recolor, give them notes.
- **Connect** cards with **typed relations** — supports / contradicts / references / pending, plus any custom types you define (each with its own color, line style, and arrow heads).
- **Work in projects** — keep separate canvases for different research threads; the toolbox is shared.

Everything lives in `chrome.storage.local`. The only outbound request is to Semantic Scholar, and only when you save a page that contains a DOI.

## Screenshots

| Canvas | Toolbox & Popup | Settings |
|---|---|---|
| ![Canvas](images/screenshot-1-canvas.png) | ![Popup](images/screenshot-2-popup.png) | ![Settings](images/screenshot-3-settings.png) |

## Install

> **Status:** publicly available on the Chrome Web Store *(link coming soon)*.

### From source

Requires Node.js 20+.

```bash
git clone https://github.com/Inanna2003/research-canvas
cd research-canvas
npm install
npm run build           # outputs to .output/chrome-mv3/
```

Then in Chrome: `chrome://extensions` → enable *Developer mode* → *Load unpacked* → select `.output/chrome-mv3/`.

For development with auto-reload:

```bash
npm run dev
```

## How it works

The extension is split into three surfaces:

- **Popup** (toolbar icon): open canvas, save current page.
- **Canvas page** (`canvas.html`): the main UI — toolbox sidebar, drag-and-drop placement, typed relations, projects, settings.
- **Background service worker**: registers the right-click *Save to ResearchCanvas* context menus and captures the active tab when invoked.

Capturing a page uses `activeTab` + `scripting.executeScript` to read OG tags, the page title, and any DOI patterns in the visible text (no persistent content script, no `<all_urls>`).

Data model (simplified):

```
Project { name, placements[], relations[], groups[], viewport }
Card { id, type: web|pdf|paper|note, url, title, ... }
Placement { card, position }
Relation { id, source, target, type }
Group { id, label, color, members[] }
```

## Privacy

ResearchCanvas does not collect telemetry, does not sign you in, does not sync. All data is stored locally. The only network traffic the extension generates is a DOI lookup against `api.semanticscholar.org` — and only when the page you save contains a DOI.

See [PRIVACY_POLICY.md](PRIVACY_POLICY.md) for the full statement.

## Tech

- [WXT](https://wxt.dev/) (Vite-based extension framework) + React 18 + TypeScript
- [React Flow / @xyflow/react](https://reactflow.dev/) for the canvas
- Tailwind CSS v4
- Semantic Scholar public API (no key required)

## Contributing

Issues and pull requests are welcome. Please file an issue describing the change you'd like to make before sending large PRs, so we can discuss scope.

## License

[MIT](LICENSE) © Inanna2003
