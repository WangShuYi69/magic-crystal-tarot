import fs from 'node:fs';
import path from 'node:path';

const candidates = [
  path.resolve('node_modules/@mediapipe/tasks-vision/wasm'),
  path.resolve('../node_modules/@mediapipe/tasks-vision/wasm'),
];
const srcDir = candidates.find((p) => fs.existsSync(p));
const destDir = path.resolve('public/mediapipe/wasm');

if (!srcDir) {
  console.warn('[copy-mediapipe-wasm] Source directory not found in candidates:', candidates);
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });
for (const entry of fs.readdirSync(srcDir)) {
  const srcPath = path.join(srcDir, entry);
  const destPath = path.join(destDir, entry);
  if (fs.statSync(srcPath).isFile()) {
    fs.copyFileSync(srcPath, destPath);
  }
}
console.log('[copy-mediapipe-wasm] Synced MediaPipe WASM files to public/mediapipe/wasm');
