# API

## Phase 1 extension messages

| Source | Destination | Message | Result |
| --- | --- | --- | --- |
| Side panel | Service worker | `GET_VIDEO_CONTEXT` | Active tab ID and validated page state for the panel window |
| Side panel | Service worker | `GET_PLAYBACK_POSITION` | Current position or structured player error |
| Side panel | Service worker | `SEEK_TO_TIMESTAMP` | Updated position or structured player error |
| Service worker | Top-level content script | `READ_PAGE`, `READ_PLAYBACK`, `SEEK` | Page state or playback result |
| Top-level content script | Service worker | `VIDEO_CHANGED` | Signals a change in video identity or metadata |
| Service worker | Side panel | `CONTEXT_INVALIDATED` | Prompts a fresh context request for the affected window |

The source of truth for message validation is [the shared package](../packages/shared/src/index.ts). Playback requests target the window's active video and reject mismatched IDs, nonfinite timestamps, and out-of-range seeks.

## Planned REST endpoints

Phase 3 will introduce a localhost HTTP server. The planned routes are `GET /api/health`, `POST /api/v1/context`, `GET /api/v1/context/:contextId/status`, `DELETE /api/v1/context/:contextId`, and `POST /api/v1/chat`. Phase 4 adds `POST /api/v1/summary`. Request limits, context ownership, retention, and stream event schemas will be documented alongside the implementation.
