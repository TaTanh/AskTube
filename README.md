# TubeMind AI

TubeMind AI is a transcript-first study companion for YouTube. Phase 1 provides the native Chrome side panel, live video metadata, and the browser messaging foundation.

## Install locally

Requirements are Node.js 24.15+ (24.x), pnpm 11.25.0, and Chrome 114 or later.

```sh
pnpm install --frozen-lockfile
pnpm build
```

1. Open `chrome://extensions` and enable **Developer mode**.
2. Choose **Load unpacked** and select `apps/extension/.output/chrome-mv3`.
3. Open a standard watch page at `https://www.youtube.com/watch` and choose a video. If the tab was already open before installation, reload it.
4. Select **TubeMind AI** in the Chrome Extensions menu or pin the toolbar icon. The native panel shows the active video and follows navigation within the window.
5. Open **Settings** in the panel to select the system, light, or dark theme.

Chat, Summary, and Transcript show their current availability. Phase 1 requires no backend or credentials. It supports standard recorded watch pages and displays dedicated states for Shorts and detected live streams.

## Develop and verify

```sh
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
```

Use a separate development browser when running WXT. The production build includes the service worker, content script, and panel. Playwright loads the bundled MV3 extension in an isolated Chrome for Testing profile and serves deterministic watch-page fixtures.

## Project docs

- [Architecture](docs/ARCHITECTURE.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [API](docs/API.md)
- [Transcript providers](docs/TRANSCRIPT_PROVIDERS.md)
- [Security](docs/SECURITY.md)
- [Progress](docs/PROGRESS.md)
