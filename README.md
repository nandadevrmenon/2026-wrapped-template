# Your year, in motion

A personalisable 36-second year-recap video: a moving calendar, twelve monthly
memories, a sweeping photo wall, and a year-to-next-year ending.

The animation is already built. Add your own photos and let an AI coding tool
handle setup using [the ready-to-send prompt](PROMPT.md), or follow the steps
below yourself. No API key is needed for the local template workflow.

## Start here

1. Download this repo as a ZIP and unzip it, or create your own copy on GitHub.
2. Open the unzipped folder in your AI coding tool.
3. Add photos to `my-media/january/` through `my-media/december/`. Add extra photos
   to `my-media/wall/` for the collage. See [media instructions](my-media/README.md).
4. Copy the prompt from [PROMPT.md](PROMPT.md) into your AI coding tool.

You can try it before adding photos: empty folders use neutral sample artwork.
Your personal media stays local and is excluded from Git.

## Run it yourself

Install **Node.js 22.19 or newer**, **FFmpeg**, and Chrome/Chromium. Git is only
needed if you choose to clone the repository instead of downloading a ZIP.

```sh
npm ci
npm run dev
```

`npm ci` prepares the sample composition. Open the Studio URL printed in your
terminal. Stop the foreground preview with Ctrl+C. To keep a preview running
for review with an AI tool, use `npm run preview` instead.

After adding photos or editing settings:

```sh
npm run media
npm run verify
npm test
npm run check
```

When you are happy with the preview:

```sh
npm run render
```

The MP4 is written to `renders/recap.mp4`. Default output is 1920×1080, 30fps,
36 seconds. This is a landscape template; vertical reframing needs layout work.

## Change the details

Edit `recap.config.json`:

```json
{
  "year": 2026,
  "endingMessage": "Looking forward to it",
  "featureCaption": "A year to remember",
  "accentColor": "#ee3217",
  "music": {
    "file": "assets/audio/default-music.mp3",
    "startSeconds": 50,
    "volume": 0.55
  }
}
```

The calendar dates adjust to the year. The ending changes from that year to the
next, including rollovers such as 2029→2030. Keep the ending to 45 characters
and the December caption to 30. A short caption looks best. Colour changes may
affect contrast; run the check after changing it.

The **original music is included by default**, using its 00:50–01:26 excerpt,
with the original sound-effect cues. Replacement tracks use the same fixed
timing; the importer does not detect beats or automatically resynchronise the
animation. Set music.file to null to remove background music.

## What goes where

| Location | Purpose |
| --- | --- |
| `PROMPT.md` | Prompt to give your AI coding tool |
| `recap.config.json` | Year, messages, colour, music |
| `my-media/` | Your original photos, clips, and optional music; ignored by Git |
| `templates/` | Editable scene source and fixed photo-wall geometry |
| `scripts/prepare.mjs` | Imports media and builds the personalised composition |
| `assets/` | Bundled font, GSAP, default soundtrack, and sound effects |
| `index.html`, `compositions/`, `assets/generated/` | Rebuilt outputs; ignored by Git |
| `renders/`, `.hyperframes/` | Exports and caches; ignored by Git |

Edit scene source in templates/, not generated HTML. Run `npm run media` after
editing. Historical one-off editing scripts and personal photo inventories
from the original project are intentionally absent.

## Publish your copy on GitHub

Create an empty repository on your GitHub account, then from this folder:

```sh
git init -b main
git add .
git status --short
git commit -m "Add year recap video template"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

Use your own repository URL in the remote command. Check the staged list before
committing: personal media, node_modules, and renders should not appear.
After publishing, you can enable GitHub's template-repository setting. Share
the repo link and tell people to download it and paste PROMPT.md into their AI
coding tool. People do not need Git to use the ZIP download.

## Troubleshooting

- **HEIC won't import:** export those photos as JPG first.
- **FFmpeg not found:** install it and reopen your terminal or coding tool.
- **Photos are missing:** rerun `npm run media`; check the month folder names.
- **A different photo was selected:** rename the preferred image `00-cover.jpg`.
- **Music starts at the wrong place:** set music.startSeconds in the config.
- **Browser/check fails:** read the reported error. The first check may need a
  browser download or local browser permissions. Don't treat lint alone as a
  successful playback check.

Code is provided under [MIT](LICENSE). Fonts, GSAP, soundtrack, and sound effects
have their own terms; see [third-party notices](THIRD_PARTY_NOTICES.md).
