import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

const VOICE_DIR = path.resolve(ROOT, 'public/voice');
const TTS_DIR = path.resolve(ROOT, 'public/voice-tts');
const VIRTUAL_ID = 'virtual:voice-manifest';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

function wavIds(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.wav'))
    .map((f) => f.slice(0, -4));
}

/**
 * Озвучка Вари:
 *  - virtual:voice-manifest — какие фразы уже записаны Варей (public/voice) и какие есть
 *    во временной озвучке голосом Windows (public/voice-tts);
 *  - POST /__voice/save?id=... — Студия записи сохраняет WAV-файл в public/voice (только в режиме разработки).
 */
function voicePlugin(): Plugin {
  return {
    name: 'matikotik-voice',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      return `export default ${JSON.stringify(wavIds(VOICE_DIR))};
export const tts = ${JSON.stringify(wavIds(TTS_DIR))};`;
    },
    configureServer(server) {
      server.middlewares.use('/__voice/save', (req, res) => {
        const url = new URL(req.url ?? '', 'http://localhost');
        const id = url.searchParams.get('id') ?? '';
        if (req.method !== 'POST' || !/^[a-z0-9_]+$/.test(id)) {
          res.statusCode = 400;
          res.end('bad request');
          return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          fs.mkdirSync(VOICE_DIR, { recursive: true });
          fs.writeFileSync(path.join(VOICE_DIR, `${id}.wav`), Buffer.concat(chunks));
          res.end('ok');
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [voicePlugin()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
});
