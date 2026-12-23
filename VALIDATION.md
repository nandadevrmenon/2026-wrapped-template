# Validation

- Pinned HyperFrames updated from the source project’s 0.10.56 to 0.10.64.
- `npm run verify` passes: all local references exist; 12 months and 55 wall tiles; no private paths in generated HTML.
- `npm test` passes: clean sample build, replacement photos, wall fallback, original input preservation, December 3:4 handoff, escaped captions, 2029→2030 rollover, and unsupported input handling.
- `npm run check -- --no-craft --budget 60s` passes: lint, browser runtime, layout (10 samples), motion, contrast (58/58 checks), and audio. The optional craft pass was skipped.
- Sample scenes visually inspected at 1.5s, 6s, 14s, 24s, 35s, and 35.75s.
- Git ignore rules verified for personal media, generated media, exports, and dependencies.
- No final MP4 is included; recipients preview and export their own version.

In restricted coding environments, HyperFrames may need permission to start a local server and write its local cache. Its in-process fallback can produce misleading audio CORS failures. The passing browser check used an actual local server.
