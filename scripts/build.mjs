import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const publicUrl = process.env.SITE_URL?.trim() || (process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
const origin = publicUrl ? new URL(publicUrl).origin : '';
if (publicUrl && !/^https?:\/\//.test(origin)) throw new Error('SITE_URL must be an HTTP(S) URL.');

await build();
const temp = await mkdtemp(join(process.cwd(), '.prerender-'));
try {
  await build({ build: { ssr: 'src/entry-server.tsx', outDir: temp, copyPublicDir: false } });
  const { renderPortfolio } = await import(pathToFileURL(join(temp, 'entry-server.js')).href);
  let html = await readFile('dist/index.html', 'utf8');
  html = html.replace('<div id="root"></div>', () => `<div id="root">${renderPortfolio()}</div>`);
  if (origin) {
    html = html.replace('content="/social-preview.jpg"', `content="${origin}/social-preview.jpg"`);
    html = html.replace('</head>', `  <link rel="canonical" href="${origin}/" />\n    <meta property="og:url" content="${origin}/" />\n  </head>`);
  }
  await writeFile('dist/index.html', html);
} finally {
  await rm(temp, { recursive: true, force: true });
}
