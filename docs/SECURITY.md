# Security and privacy

## Phase 1

- The manifest requests `sidePanel` and `storage` plus the `https://www.youtube.com/*` host permission. The content script needs the full YouTube origin to observe same-document navigation into watch pages.
- The service worker accepts panel requests from the packaged panel URL and video change notifications from active, top-level YouTube frames. Shared schemas validate requests and results. The content script checks the current video again before seeking.
- The app stores the theme preference in Chrome local storage. The service worker reconstructs active context, and the panel holds current metadata in memory.
- The panel fetches the current video thumbnail from YouTube's image CDN with the referrer suppressed. React renders extracted page metadata as text, and the build packages its executable code locally.
- This phase makes no requests to a backend, transcript service, or AI provider.

Later phases require explicit consent for external AI processing, server-only credentials, restricted endpoints, context ownership checks, cache retention and deletion, and safe Markdown rendering. Review YouTube, Chrome Web Store, and provider policies before a public release.
