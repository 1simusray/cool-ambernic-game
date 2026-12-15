// Copies the static game into dist/ — the folder Capacitor wraps for Android.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
for (const f of ['index.html', 'styles.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']) {
  if (existsSync(f)) cpSync(f, `dist/${f}`);
}
cpSync('src', 'dist/src', { recursive: true });
console.log('dist/ built ✓');
