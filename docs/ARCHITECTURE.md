# TubeMind AI architecture

## Phase 1 decisions

Use a pnpm workspace with a WXT extension and shared TypeScript contracts. The supplied [structure diagram](../Structure.svg) describes the target architecture. The backend and AI workflows enter in their scheduled phases.

Use one native Chrome side panel per window. It follows that window’s active tab, including transitions to unsupported pages. Chrome provides the panel’s placement and close controls. Chrome 114 is the API baseline. The generated extension targets Manifest V3.

The YouTube content script owns live video identity, page metadata, and the HTML video element. It runs on the YouTube origin so navigation into a watch page also works from the homepage. It classifies URLs locally and scrapes metadata only on supported watch pages. Navigation, metadata events, and a short-lived observer reconcile changes without continuously scraping the page.

The service worker routes schema-validated messages between the panel and top-level YouTube content scripts. It reconstructs context by querying the active tab, so worker suspension requires no state recovery. The panel rejects obsolete responses and resets video-scoped views when the tab or video changes. Theme is a local Chrome Storage preference.

Use local Lucide icons, React, Tailwind CSS with CSS theme tokens, and Zustand. Add Markdown rendering and shadcn components when the relevant workflows need them. Do not request transcript, caption, or backend access in Phase 1.

## Target data flow

1. A permitted transcript adapter produces normalized, versioned segments for a video.
2. The panel prepares the segments locally and persists permitted cache entries and chats in IndexedDB.
3. Explicit AI processing consent allows the panel to register a versioned context with a localhost Express API.
4. Separate QA and summary workflows share retrieval, configurable provider transport, and citation validation. The client renders clickable timestamps derived from validated segment data.

## Compatibility references

- [Chrome Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel)
- [WXT entrypoints](https://wxt.dev/guide/essentials/entrypoints)
- [WXT frontend integrations](https://wxt.dev/guide/essentials/frontend-frameworks)
