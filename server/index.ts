import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { join } from 'node:path';
import express from 'express';
import { createApp, onError } from './app.ts';
import { openDb } from './db.ts';

const root = join(import.meta.dirname, '..');
const port = Number(process.env.PORT) || 5190;
let password = process.env.BAR_PASSWORD;
if (!password) {
  password = randomBytes(6).toString('hex');
  console.log(`BAR_PASSWORD is not set. For this run only, the bar password is: ${password}`);
}

const app = createApp(openDb(process.env.DB_FILE || join(root, 'rickety.db')), password);
const server = createServer(app);
// Every table code and every order shares one page, which reads the address itself
app.use((req, _res, next) => {
  if (/^\/[to]\/\w+\/?$/.test(req.path)) req.url = '/table.html';
  else if (/^\/bar\/?$/.test(req.path)) req.url = '/bar.html';
  next();
});

if (process.env.NODE_ENV === 'production') {
  const dist = join(root, 'dist');
  app.use('/assets', express.static(join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dist));
  app.get('/{*page}', (_req, res) => res.status(404).sendFile('index.html', { root: dist }));
} else {
  const vite = await (await import('vite')).createServer({
    root,
    server: { middlewareMode: true, hmr: { server } },
  });
  app.use(vite.middlewares);
}
app.use(onError);
server.listen(port, () => console.log(`Rickety is open at http://localhost:${port}`));
