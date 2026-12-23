import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function verify(root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')) {
  const files = ['index.html', 'compositions/calendar.html', 'compositions/memories.html', 'compositions/bento.html'];
  for (const file of files) {
    const text = await fs.readFile(path.join(root, file), 'utf8');
    if (/\{\{[A-Z_]+\}\}/.test(text)) throw new Error(`Unresolved template token in ${file}`);
    if (/[/]Users[/]|[A-Z]:\\Users\\/.test(text)) throw new Error(`Private absolute path in ${file}`);
    for (const match of text.matchAll(/(?:\b(?:src|poster|data-composition-src)="|url\(['"]?)([^'"\s)]+)/g)) {
      if (match[1].startsWith('#')) continue;
      const target = path.resolve(root, path.dirname(file), match[1]);
      if (!target.startsWith(root + path.sep)) throw new Error(`External reference in ${file}: ${match[1]}`);
      await fs.access(target);
    }
  }
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'assets/generated/manifest.json'), 'utf8'));
  if (manifest.media.length !== 12 || manifest.wallCount !== 55) throw new Error('Expected 12 months and 55 wall tiles.');
  const index = await fs.readFile(path.join(root, 'index.html'), 'utf8');
  if (!index.includes('data-duration="36"')) throw new Error('Unexpected root duration.');
  console.log('Verified: 12 months, 55 tiles, 36 seconds, all local asset references exist, no private paths.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  verify().catch(error => { console.error(error.message); process.exitCode = 1; });
}
