# Personalise this template

Read README.md and PROMPT.md before making changes. This is a fixed 36-second,
1920×1080, 30fps HyperFrames composition. Keep its existing animation and timing
unless the user explicitly requests a redesign.

1. Run `npm ci` (Node 22.19+ and FFmpeg are prerequisites).
2. Read recap.config.json. Copy user-supplied media into my-media/, never move
   or delete their originals. See my-media/README.md for supported formats.
3. Use `npm run media` to generate the personalised composition. Do not edit
   index.html, compositions/, or assets/generated/ directly: they are rebuilt.
   Edit templates/ only when the user asks for an animation or layout change.
4. Run `npm run verify`, `npm test`, and `npm run check`.
5. Run `npm run preview` for a persistent Studio preview. Verify the URL is
   reachable and use the exact URL printed by HyperFrames. Review the calendar,
   monthly cuts, December-to-wall handoff, wall sweep, and final year wipe.
6. Ask the user to review before running `npm run render`. Output goes to
   renders/recap.mp4. If they already explicitly approved an export, proceed.

Empty monthly folders use sample artwork. First filename in case-sensitive
alphabetical order wins. Wall images repeat to fill 54 slots, or fall back to
monthly posters. Tile zero is always December. Report missing months clearly.
Keep the bundled default music and its start offset unless asked to change it.
The December feature is always a 3:4 still for its seamless handoff; videos in
other months are silent. No beat detection or automatic retiming is provided.

Never add personal input files, generated assets, exports, caches, or credentials
to Git. The default bundled soundtrack is intentional and is documented in
THIRD_PARTY_NOTICES.md. Do not replace it without the user's request.
