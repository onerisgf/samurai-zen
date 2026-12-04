import express from 'express';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.static(__dirname));

const { SAMURAI_TLS_CERT, SAMURAI_TLS_KEY, SAMURAI_TLS_HOST } = process.env;
if (Boolean(SAMURAI_TLS_CERT) !== Boolean(SAMURAI_TLS_KEY)) {
  throw new Error('Defina SAMURAI_TLS_CERT e SAMURAI_TLS_KEY juntos.');
}
const server = SAMURAI_TLS_CERT ? createServer({
  cert: readFileSync(SAMURAI_TLS_CERT),
  key: readFileSync(SAMURAI_TLS_KEY)
}, app) : app;

const host = SAMURAI_TLS_CERT && SAMURAI_TLS_HOST ? SAMURAI_TLS_HOST : '0.0.0.0';
server.listen(PORT, host, () => {
  const protocol = SAMURAI_TLS_CERT ? 'https' : 'http';
  console.log(`Samurai Zen server running at ${protocol}://${host}:${PORT}`);
});

if (SAMURAI_TLS_CERT && SAMURAI_TLS_HOST && SAMURAI_TLS_HOST !== '127.0.0.1' && SAMURAI_TLS_HOST !== '0.0.0.0') {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Samurai Zen local HTTP at http://localhost:${PORT}/`);
  });
}
