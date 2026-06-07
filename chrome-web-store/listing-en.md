# Chrome Web Store Listing — English

> Copy each section into the corresponding field in the Chrome Web Store developer dashboard.

## Name

ResearchCanvas

## Short description

> Max 132 characters. Currently: 122.

Save web pages, PDFs, and academic papers as cards on a visual canvas, then connect them with typed relations.

## Category

Productivity

## Language

English

## Detailed description

ResearchCanvas helps you **collect, organize, and connect** what you find on the web — articles, PDFs, and academic papers — as visual cards on a freeform canvas.

When you're researching across many tabs, it becomes hard to keep track of which source supports what, which contradicts which, and what you've already read. ResearchCanvas gives you a place to spread those sources out, draw lines between them, and watch your thinking take shape.

═══ Highlights ═══

▸ **One-click capture from any tab** — right-click a page or selected text and choose "Save to ResearchCanvas" to add it as a card to your toolbox. Or use the toolbar popup to save the current page directly.

▸ **Automatic paper recognition** — when a saved page contains a DOI, ResearchCanvas fetches the title, authors, journal, year, and citation count via Semantic Scholar (no API key required).

▸ **Drag cards onto a visual canvas** — arrange them spatially, group related ones, recolor by topic, leave notes per card.

▸ **Typed relations** — supports, contradicts, references, pending, plus any custom types you define. Each type has its own color, line style, and start/end arrow heads.

▸ **Multiple projects** — keep separate canvases for different research threads. The toolbox is shared across all projects.

▸ **PDF picture-in-picture** — open PDFs in a floating window so you can read while editing your canvas (Chrome 116+).

▸ **Local-first** — everything lives in your browser. Nothing is sent to any server, except a DOI lookup to Semantic Scholar when you save a page that contains one.

▸ **Keyboard friendly** — Esc to deselect, Cmd/Ctrl+A to select all, Shift+drag for additive box selection.

═══ Why this exists ═══

If your tab bar is a graveyard of half-read tabs and your notes don't link back to where you found them, ResearchCanvas is for you. It's built for people who think on canvases — students writing literature reviews, journalists tracing claims, knowledge workers turning scattered reading into something coherent.

═══ Privacy ═══

ResearchCanvas stores all data locally using chrome.storage.local. The only network request the extension makes is to api.semanticscholar.org when you save a page that contains a DOI, in order to look up that paper's metadata. No telemetry, no analytics, no account, no sync, no ads.

## Single purpose

Help researchers, students, and journalists collect, organize, and connect web pages, PDFs, and academic papers on a visual canvas with typed relations.

## Permission justifications

> Paste each into the matching permission field in the dashboard.

### activeTab

Required to read the URL, title, and selected text of the current tab when the user clicks "Save to ResearchCanvas" in the toolbar popup or the right-click context menu. Access is granted only by user action and only for the active tab.

### contextMenus

Adds a right-click menu item ("Save to ResearchCanvas") so users can save the current page or selected text as a card without opening the popup.

### scripting

Used to run a small, one-shot script in the active tab when the user explicitly invokes save, in order to extract metadata such as Open Graph tags, the page title, and DOI patterns from the visible text. Not used for persistent injection or content modification.

### storage

Used to save the user's cards, canvas placements, relations, projects, and settings in chrome.storage.local. Data does not leave the browser.

### Host permission: https://api.semanticscholar.org/*

When a saved page contains a DOI, ResearchCanvas fetches the corresponding paper's metadata (title, authors, journal, year, citation count) from the free public Semantic Scholar Academic Graph API. Only the DOI is included in the request. No API key, no user data.

### Remote code

The extension does not load or execute remote code. All JavaScript ships in the package.

## Data usage disclosures

Tick:

- [x] Personally identifiable information: **No**
- [x] Health information: **No**
- [x] Financial and payment information: **No**
- [x] Authentication information: **No**
- [x] Personal communications: **No**
- [x] Location: **No**
- [x] Web history: **No** *(saved pages are user-initiated card data, stored locally only)*
- [x] User activity: **No**
- [x] Website content: **No** *(only the page that the user actively saves; stored locally only; not transmitted)*

Certifications:

- [x] I do not sell or transfer user data to third parties, outside of the approved use cases.
- [x] I do not use or transfer user data for purposes unrelated to my item's single purpose.
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.

## Privacy policy URL

Host PRIVACY_POLICY.md publicly (GitHub Pages, the repository's raw file URL, or a personal site) and paste that URL here.
