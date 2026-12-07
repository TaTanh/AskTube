# Transcript providers

Phase 1 reads visible watch-page metadata and standard playback properties. Transcript acquisition and import are scheduled for Phase 2.

Phase 2 starts with manual import of authorized plain text, timestamped text, SRT, and WebVTT. When YouTube provides **Show transcript** for a video, users can use it to inspect the transcript and may import content they are authorized to use. An official caption adapter requires authorization for its caption operations. Evaluate an optional external provider only after verifying its permissions and terms. Missing timestamps should stay unset.

All adapters will return normalized segments with source and language metadata when available.
