import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { prepare, ROOT, validateConfig, renderTemplate } from '../scripts/prepare.mjs';
import { verify } from '../scripts/verify.mjs';

test('rejects invalid settings and unknown template tokens', async () => {
  const config = JSON.parse(await fs.readFile(path.join(ROOT, 'recap.config.json'), 'utf8'));
  assert.throws(() => validateConfig({ ...config, year: 9999 }));
  assert.throws(() => validateConfig({ ...config, accentColor: 'red' }));
  assert.throws(() => validateConfig({ ...config, endingMessage: 'x'.repeat(46) }));
  assert.throws(() => validateConfig({ ...config, music: { ...config.music, volume: 2 } }));
  assert.throws(() => renderTemplate('{{UNKNOWN}}', {}));
});

test('fresh sample build and user replacements preserve all references and December handoff', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'recap-template-test-'));
  try {
    await fs.cp(path.join(ROOT, 'templates'), path.join(root, 'templates'), { recursive: true });
    await fs.cp(path.join(ROOT, 'assets/fonts'), path.join(root, 'assets/fonts'), { recursive: true });
    await fs.cp(path.join(ROOT, 'assets/audio/sfx'), path.join(root, 'assets/audio/sfx'), { recursive: true });
    for (const file of ['gsap.min.js', 'motion.js']) await fs.copyFile(path.join(ROOT, 'assets', file), path.join(root, 'assets', file));
    const config = JSON.parse(await fs.readFile(path.join(ROOT, 'recap.config.json'), 'utf8'));
    config.year = 2029;
    config.music.file = null;
    config.featureCaption = 'Home & away';
    config.endingMessage = '<My next chapter>';
    await fs.writeFile(path.join(root, 'recap.config.json'), JSON.stringify(config));
    await prepare(root);
    await verify(root);
    let manifest = JSON.parse(await fs.readFile(path.join(root, 'assets/generated/manifest.json')));
    assert.equal(manifest.sampleMonths.length, 12);
    assert.equal(manifest.music, false);
    const ending = await fs.readFile(path.join(root, 'compositions/bento.html'), 'utf8');
    const before = [...ending.matchAll(/class="bento-final-face bento-year-before">(\d)</g)].map(a => a[1]).join('');
    const after = [...ending.matchAll(/class="bento-final-face bento-year-after"[^>]*>(\d)</g)].map(a => a[1]).join('');
    assert.equal(before, '2029');
    assert.equal(after, '2030');
    assert.ok(ending.includes('&lt;My next chapter&gt;'));
    assert.ok(ending.includes('src="../assets/generated/month-12.jpg"'));
    const input = await sharp({ create: { width: 1200, height: 600, channels: 3, background: '#ff00cc' } }).jpeg().toBuffer();
    for (const file of ['january/00-cover.jpg', 'december/cover.jpg', 'wall/photo.jpg']) await fs.writeFile(path.join(root, 'my-media', file), input);
    await prepare(root);
    await verify(root);
    manifest = JSON.parse(await fs.readFile(path.join(root, 'assets/generated/manifest.json')));
    assert.equal(manifest.sampleMonths.length, 10);
    assert.equal(manifest.media[0].width / manifest.media[0].height, 2);
    assert.equal(manifest.media[11].width / manifest.media[11].height, 3 / 4);
    assert.deepEqual(await fs.readFile(path.join(root, 'my-media/january/00-cover.jpg')), input);
    const wall = await fs.readFile(path.join(root, 'compositions/bento.html'), 'utf8');
    assert.ok(wall.includes('assets/generated/wall-54.jpg'));
    // Bad inputs must leave the previous working build intact.
    await fs.writeFile(path.join(root, 'my-media/february/photo.heic'), 'unsupported');
    await assert.rejects(prepare(root), /Convert HEIC to JPG/);
    await verify(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
