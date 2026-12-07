# Implementation plan

Complete each phase’s acceptance checks before starting the next phase.

| Phase | Work | Acceptance check |
| --- | --- | --- |
| 1. Extension foundation | Initialize WXT, React, Tailwind, and shared contracts. Implement the native panel, YouTube detection, metadata, navigation, and message routing. | Build MV3 and exercise watch navigation, metadata refresh, and tab isolation in a Chromium browser. |
| 2. Transcripts | Add authorized and manual provider interfaces, parsers, normalization, cache, search, and timestamp seeking from transcript rows. | Import real permitted transcript formats and navigate to source timestamps. Evaluate an official authorized integration with appropriate credentials. |
| 3. Backend and QA | Add Express, owned contexts, consent, provider configuration, SSE, cancellation, isolated conversations, and validated citations. | Verify mocked streams and one separately configured live provider flow. |
| 4. Summaries | Add structured results, three modes, cache, and Markdown export. | Validate output schema and evidence references. |
| 5. Long videos | Add bounded retrieval, cue-aware selection, hierarchical summaries, and conversation compression. | Test budget boundaries, retrieval ranking, and context isolation on long inputs. |
| 6. Refinement | Complete settings, local history, accessibility, performance, and failure recovery. | Exercise persisted state, deletion, narrow panels, keyboard use, and recovery paths. |
| 7. Release | Run full checks, audit permissions and provider policies, document submission, and package the release. | Verify the unpacked and packaged builds plus the release checklist. |

## Phase 1 checklist

- [x] Verify package peer ranges, tooling, and Chrome API compatibility.
- [x] Build the workspace, manifest, and native side panel.
- [x] Implement page detection, metadata, playback routing, and SPA updates.
- [x] Implement the responsive shell, video context card, primary views, and theme setting.
- [x] Run lint, type checks, unit tests, production build, and browser integration tests.
- [x] Record tested behavior and limitations.
