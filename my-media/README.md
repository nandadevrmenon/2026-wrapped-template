# Put your memories here

Put one photo in each month folder: january, february, march, april, may, june,
july, august, september, october, november, december. Filenames can be anything.
If you add several, the first filename in case-sensitive alphabetical order is
selected. Rename your preferred one `00-cover.jpg` to make it win.

- Photos: JPG/JPEG, PNG, WebP, AVIF, TIFF. Convert HEIC to JPG first.
- Optional monthly clips: standard SDR MP4, MOV, M4V. Audio is muted. The first
  four seconds are prepared; short clips loop. Use SDR exports for HDR phone
  footage; this importer does not perform HDR tone mapping.
- December is a still cropped to 3:4 to match the photo-wall transition. If you
  supply a video for December, its first frame is used.
- January–November photos retain their natural proportions in the main view.
- The wall uses fixed rounded tiles and crops images to fill them.
- Empty months show sample artwork so the project always has a visual fallback.

Put extra photos in wall/ for the collage. The first 54 alphabetically sorted
images fill its remaining slots; fewer images repeat. Without wall photos,
monthly posters repeat instead. December owns the first tile automatically.
Videos are supported in month folders, not wall/.

Put replacement music in music/ and set music.file to its relative path in
recap.config.json. Set music.file to null for no background music (sound effects
remain). The original soundtrack and its 50-second offset are the defaults.

Run `npm run media` after changing inputs or settings. Originals are never
modified. These folders are excluded from Git; do not force-add your photos.
