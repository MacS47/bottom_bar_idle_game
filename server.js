import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 4173);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!['index.html', 'styles.css', 'game.js', 'engine.js', 'ui.js', 'cards.js', 'battle-view.js', 'scene-controller.js', 'sprites.js', 'pixel-art.js', 'pixel-scene.js', 'sw.js', 'manifest.webmanifest', 'kenney_micro-roguelike/Tilemap/colored_tilemap_packed.png'].includes(file) && !/^assets\/(?:fonts\/)?[a-zA-Z0-9_.-]+\.(png|webp|svg|woff2|txt)$/.test(file)) {
      response.writeHead(404).end('Not found');
      return;
    }
    const data = await readFile(resolve(root, file));
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(data);
  } catch (error) {
    response.writeHead(500).end('Internal server error');
    console.error(error);
  }
}).listen(port, () => console.log(`Horda Eterna: http://localhost:${port}`));
