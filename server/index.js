import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const DEFAULT_PORT = process.env.NODE_ENV === 'production' ? 3000 : 3001;
const PORT = Number(process.env.PORT) || DEFAULT_PORT;
const isProd = process.env.NODE_ENV === 'production';

if (isProd) {
  const clientDist = path.join(__dirname, '../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'digital-darkroom' });
  });
}

const server = app.listen(PORT, () => {
  console.log(`[server] http://localhost:${PORT}${isProd ? ' (production)' : ' (API only — 前端请看 :5173)'}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[server] 端口 ${PORT} 已被占用。可执行: lsof -ti :${PORT} | xargs kill -9`);
    console.error(`[server] 或改用其他端口: PORT=3002 npm run dev --prefix server`);
    process.exit(1);
  }
  throw err;
});
