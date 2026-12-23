import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const IMAGES = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);
const VIDEOS = new Set(['.mp4', '.mov', '.m4v']);
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const title = s => s[0].toUpperCase() + s.slice(1);

export function validateConfig(c) {
  if (!Number.isInteger(c.year) || c.year < 1000 || c.year > 9998) throw new Error('year must be an integer from 1000 to 9998.');
  for (const [key, limit] of [['endingMessage', 45], ['featureCaption', 30]]) {
    if (typeof c[key] !== 'string' || c[key].length > limit || /[\r\n]/.test(c[key])) throw new Error(`${key} must be a single line of at most ${limit} characters.`);
  }
  if (!/^#[a-f\d]{6}$/i.test(c.accentColor)) throw new Error('accentColor must be a six-digit hex colour, e.g. #ee3217.');
  if (!c.music || !(c.music.file === null || typeof c.music.file === 'string')) throw new Error('music.file must be a relative file path or null for silence.');
  if (!Number.isFinite(c.music.startSeconds) || c.music.startSeconds < 0) throw new Error('music.startSeconds must be nonnegative.');
  if (!Number.isFinite(c.music.volume) || c.music.volume < 0 || c.music.volume > 1) throw new Error('music.volume must be between 0 and 1.');
  return c;
}

export function renderTemplate(source, values) {
  return source.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`Unknown template token: ${key}`);
    return String(values[key]);
  });
}

function localFile(root, relative) {
  if (path.isAbsolute(relative)) throw new Error('Use paths relative to this project.');
  const resolved = path.resolve(root, relative);
  if (!resolved.startsWith(root + path.sep)) throw new Error('Media must be inside this project folder.');
  return resolved;
}

async function inputs(folder, videos = true) {
  const found = [];
  for (const entry of (await fs.readdir(folder, { withFileTypes: true })).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
    if (entry.name.startsWith('.') || entry.name.toLowerCase() === 'readme.md') continue;
    if (entry.isSymbolicLink()) throw new Error(`Copy media into ${folder}; symbolic links are not supported.`);
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGES.has(ext) && !(videos && VIDEOS.has(ext))) throw new Error(`Unsupported file ${entry.name}. Use JPG, PNG, WebP, AVIF or TIFF${videos ? ', or an SDR MP4/MOV clip' : ''}. Convert HEIC to JPG first.`);
    found.push(path.join(folder, entry.name));
  }
  return found;
}

function runFFmpeg(args) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
  if (result.error) throw new Error('FFmpeg is required for video clips and music. Install FFmpeg, then rerun npm run media.');
  if (result.status !== 0) throw new Error(`FFmpeg failed: ${result.stderr.trim()}`);
}

function sampleSVG(index) {
  const palettes = [['#b9d1c1','#577c69','#e9c090'],['#b9ccdf','#637a9e','#f3d9ae'],['#e3bea6','#b06857','#f4e3ba'],['#c9d3a6','#82955c','#efbe8e']];
  const [sky, land, sun] = palettes[index % palettes.length];
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200"><rect width="900" height="1200" fill="${sky}"/><circle cx="${230 + index * 29 % 440}" cy="300" r="130" fill="${sun}"/><path d="M0 780Q240 410 470 750T900 680V1200H0Z" fill="${land}"/><path d="M0 980Q350 650 900 1020V1200H0Z" fill="#263c38" opacity=".55"/><text x="65" y="1040" font-family="sans-serif" font-size="68" fill="#fffaf2">${title(MONTHS[index])}</text><text x="70" y="1100" font-family="sans-serif" font-size="26" fill="#fffaf2">YOUR MEMORIES GO HERE</text></svg>`);
}

export async function prepare(root = ROOT) {
  const config = validateConfig(JSON.parse(await fs.readFile(path.join(root, 'recap.config.json'), 'utf8')));
  const output = path.join(root, 'assets/generated');
  const staging = path.join(root, 'assets/.preparing');
  // Validate inputs before touching the previous working build.
  const selected = [];
  for (const month of MONTHS) {
    const folder = path.join(root, 'my-media', month);
    await fs.mkdir(folder, { recursive: true });
    selected.push((await inputs(folder))[0] ?? null);
  }
  const wallFolder = path.join(root, 'my-media/wall');
  await fs.mkdir(wallFolder, { recursive: true });
  const wallInputs = await inputs(wallFolder, false);
  const musicSource = config.music.file === null ? null : localFile(root, config.music.file);
  if (musicSource) await fs.access(musicSource);
  await fs.rm(staging, { recursive: true, force: true });
  await fs.mkdir(staging, { recursive: true });
  const media = [];
  let audio = '';
  try {
    for (let i = 0; i < 12; i++) {
      const name = `month-${String(i + 1).padStart(2, '0')}`;
      let input = selected[i] ?? sampleSVG(i);
      const isVideo = selected[i] && VIDEOS.has(path.extname(selected[i]).toLowerCase());
      if (isVideo) {
        runFFmpeg(['-i', selected[i], '-frames:v', '1', path.join(staging, `${name}-poster.png`)]);
        input = path.join(staging, `${name}-poster.png`);
      }
      let image = sharp(input).rotate().toColourspace('srgb');
      // The December feature must match the fixed 3:4 tile during the seamless pullback.
      image = i === 11 ? image.resize(1800, 2400, { fit: 'cover' }) : image.resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true });
      const info = await image.jpeg({ quality: 90 }).toFile(path.join(staging, `${name}.jpg`));
      const poster = `assets/generated/${name}.jpg`;
      let src = poster;
      if (isVideo && i !== 11) {
        // Silent, looping source preparation; framework owns playback and trim timing.
        runFFmpeg(['-stream_loop', '-1', '-i', selected[i], '-t', '4', '-an', '-vf', 'scale=1600:1600:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(staging, `${name}.mp4`)]);
        src = `assets/generated/${name}.mp4`;
      }
      if (isVideo) await fs.rm(input);
      media.push({ month: i, type: src.endsWith('.mp4') ? 'video' : 'image', src, poster, width: info.width, height: info.height });
    }
    const layout = JSON.parse(await fs.readFile(path.join(root, 'templates/wall-layout.json'), 'utf8'));
    const wall = [];
    for (let i = 0; i < layout.length; i++) {
      let src;
      if (i === 0) src = media[11].poster;
      else if (!wallInputs.length) src = media[(i - 1) % 12].poster;
      else {
        const name = `wall-${String(i).padStart(2, '0')}.jpg`;
        await sharp(wallInputs[(i - 1) % wallInputs.length]).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).toColourspace('srgb').jpeg({ quality: 88 }).toFile(path.join(staging, name));
        src = `assets/generated/${name}`;
      }
      wall.push({ ...layout[i], src });
    }
    if (musicSource) {
      const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', musicSource], { encoding: 'utf8' });
      const duration = Number(probe.stdout?.trim());
      if (probe.error || probe.status !== 0 || !Number.isFinite(duration) || duration <= config.music.startSeconds) throw new Error('Cannot read the music excerpt. Install FFmpeg/ffprobe and check music.startSeconds against the track length.');
      runFFmpeg(['-i', musicSource, '-ss', String(config.music.startSeconds), '-t', '36', '-vn', '-af', 'apad', '-ar', '48000', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', path.join(staging, 'music.mp3')]);
      // A bad offset must fail, rather than silently produce an empty audio stream.
      if ((await fs.stat(path.join(staging, 'music.mp3'))).size < 1000) throw new Error('Music excerpt is empty. Check music.startSeconds against the track length.');
      const automation = JSON.stringify({ version: 1, lanes: [{ target: 'volume', points: [{t:0,v:1},{t:35.4,v:1},{t:36,v:0}] }] });
      audio = `<audio id="recap-music" class="clip" data-timeline-role="music" src="assets/generated/music.mp3" data-start="0" data-media-start="0" data-duration="36" data-track-index="3" data-volume="${config.music.volume}" data-automation='${automation}'></audio>`;
    }
    const rows = media.map((a, i) => `<div id="memories-month-${i}" class="memories-row" data-month="${i}" style="top:${i * 152}px"><img src="../${a.poster}" alt="${title(MONTHS[i])} thumbnail"><div><div class="memories-label">${title(MONTHS[i])}</div><div class="memories-small-year">${config.year}</div></div></div>`).join('');
    const elements = media.map((a, i) => {
      const common = `id="memories-media-${i}" class="memories-photo${a.type === 'video' ? ' clip' : ''}" data-layout-allow-overflow="true" src="../${a.src}"`;
      if (a.type === 'image') return `<img ${common} alt="${title(MONTHS[i])} memory">`;
      const start = i === 0 ? 0 : 2 + i * 2 / 3;
      const duration = i === 0 ? 8 / 3 : 2 / 3;
      return `<video ${common} poster="../${a.poster}" muted playsinline preload="auto" data-start="${start}" data-duration="${duration}" data-media-start="0" data-has-audio="false" data-volume="0" data-track-index="4" aria-label="${title(MONTHS[i])} memory"></video>`;
    }).join('');
    const digits = [...String(config.year)].map((digit, i) => `<div class="bento-final-digit"><div class="bento-final-face bento-year-before">${digit}</div><div class="bento-final-face bento-year-after" style="clip-path:inset(100% 0 0 0)">${String(config.year + 1)[i]}</div></div>`).join('');
    const values = { YEAR: config.year, ACCENT: config.accentColor, ENDING_MESSAGE: escapeHTML(config.endingMessage), FEATURE_CAPTION: escapeHTML(config.featureCaption), MONTH_ROWS: rows, MEDIA_ELEMENTS: elements, MEDIA_JSON: JSON.stringify(media), WALL_TILES: wall.map((a, i) => `<div id="bento-tile-${i}" class="bento-tile" style="left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px"><img src="../${a.src}" alt="Memory ${i + 1}"></div>`).join(''), ANCHOR_JSON: JSON.stringify({ ...wall[0], source: 'December memory' }), YEAR_DIGITS: digits, AUDIO: audio };
    const files = [];
    for (const name of ['index', 'calendar', 'memories', 'bento']) {
      const source = await fs.readFile(path.join(root, 'templates', `${name}.html`), 'utf8');
      files.push([name === 'index' ? 'index.html' : `compositions/${name}.html`, renderTemplate(source, values)]);
    }
    await fs.writeFile(path.join(staging, 'manifest.json'), JSON.stringify({ sampleMonths: MONTHS.filter((_, i) => !selected[i]), media, wallCount: wall.length, music: !!audio }, null, 2) + '\n');
    await fs.mkdir(path.join(root, 'compositions'), { recursive: true });
    await fs.rm(output, { recursive: true, force: true });
    await fs.rename(staging, output);
    for (const [name, content] of files) await fs.writeFile(path.join(root, name), content);
    console.log(`Prepared 36s recap: ${selected.filter(Boolean).length}/12 custom months, ${wallInputs.length} wall images, ${audio ? 'music enabled' : 'silent'}.`);
    if (selected.some(a => !a)) console.log('Empty months use sample artwork. Add your photos, then rerun npm run media.');
    if (selected[11] && VIDEOS.has(path.extname(selected[11]).toLowerCase())) console.log('December uses its first frame as a still to preserve the wall handoff.');
  } finally {
    await fs.rm(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  prepare().catch(error => { console.error(`\nCould not prepare recap: ${error.message}`); process.exitCode = 1; });
}
