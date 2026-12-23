// Copies the static web app into www/, the folder the iOS and Android apps load.
// The web app itself needs no build step; this only picks the files to ship.
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const FILES = ['index.html', 'style.css', 'app.js', 'split.js', 'sw.js', 'manifest.webmanifest', 'privacy.html', 'icons'];
const OUT = process.argv[2] || 'www';

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of FILES) cpSync(f, `${OUT}/${f}`, { recursive: true });
console.log(`Copied ${FILES.length} entries to ${OUT}/`);
