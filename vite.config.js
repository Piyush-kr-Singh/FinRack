import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function walkDir(dir, rootDir = dir) {
  const urls = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      urls.push(...walkDir(full, rootDir));
    } else if (entry.isFile()) {
      const rel = '/' + path.relative(rootDir, full).split(path.sep).join('/');
      if (rel === '/sw.js' || rel.endsWith('.map')) continue;
      urls.push(rel);
    }
  }
  return urls;
}

function finrackPwaPlugin() {
  let outDir = 'dist';
  let isBuild = false;

  return {
    name: 'finrack-pwa',
    configResolved(config) {
      isBuild = config.command === 'build';
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!isBuild || !fs.existsSync(outDir)) return;
      const swPath = path.join(outDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const files = walkDir(outDir).sort();
      const precacheUrls = Array.from(new Set(['/', ...files]));

      const hash = crypto.createHash('sha256');
      for (const rel of files) {
        const filePath = path.join(outDir, rel.slice(1));
        hash.update(rel);
        hash.update(fs.readFileSync(filePath));
      }
      const version = `finrack-${hash.digest('hex').slice(0, 12)}`;

      const template = fs.readFileSync(swPath, 'utf8');
      const output = template
        .replace("'finrack-dev'", JSON.stringify(version))
        .replace(
          "['/', '/index.html', '/manifest.webmanifest']",
          JSON.stringify(precacheUrls)
        );
      fs.writeFileSync(swPath, output);
    },
  };
}

export default defineConfig({
  plugins: [react(), finrackPwaPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/database', 'firebase/analytics'],
        },
      },
    },
  },
});
