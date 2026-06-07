# ResearchCanvas — Privacy Policy

_Last updated: 2026-06-06_

ResearchCanvas (the "extension") respects your privacy. This document describes what data the extension handles and what it does not.

## What the extension stores

The extension stores the following data **locally** in your browser using `chrome.storage.local`:

- Cards you save (page URL, title, favicon, selected text excerpt, OGP description, optional memo)
- Cards' positions on each project's canvas
- Relations (connections) between cards
- Projects (named workspaces)
- User settings (PDF open mode, selection modifier key, relation type definitions)

This data lives on your device only. The extension does not write to `chrome.storage.sync` and does not transmit this data anywhere.

## What the extension sends over the network

The extension makes outbound network requests **only** to:

- **`https://api.semanticscholar.org/`** — when a page you save contains a DOI (Digital Object Identifier), the extension calls Semantic Scholar's public Academic Graph API to retrieve metadata about the paper (title, authors, journal, year, citation count). Only the DOI is included in the request. No API key, no user identifier, no other content from the page.

If you never save a page containing a DOI, the extension makes no outbound requests.

## What the extension does NOT do

- No telemetry or analytics
- No user account, sign-in, or identifier
- No cross-site tracking
- No advertising
- No selling, sharing, or transferring of user data to third parties
- No background data collection outside of an explicit, user-initiated save action

## Permissions and why they exist

| Permission | Purpose |
|---|---|
| `activeTab` | Read URL, title, and selected text of the tab you are currently viewing, only when you explicitly invoke "Save to ResearchCanvas" |
| `contextMenus` | Add a right-click menu item to save the current page or selected text |
| `scripting` | Run a small, one-shot script in the active tab to read Open Graph tags and detect DOI patterns at save time |
| `storage` | Persist your cards, projects, and settings locally |
| Host `https://api.semanticscholar.org/*` | Fetch academic paper metadata when a saved page contains a DOI |

The extension does **not** request `<all_urls>` or any persistent content-script injection.

## Data retention and deletion

All data is stored locally. To delete everything, either:

1. Uninstall the extension (Chrome will clear all extension storage), or
2. Use Chrome's *Site Settings → Storage* tools to clear extension data.

There is no server-side data to delete because we do not store anything server-side.

## Contact

For privacy questions or concerns, please file an issue at the project's GitHub repository.
