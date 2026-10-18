// npm run app — запускает dev-сервер Vite и открывает игру в окне Electron.
const { spawn } = require('node:child_process');
const path = require('node:path');

(async () => {
  const { createServer } = await import('vite');
  const server = await createServer({ configFile: path.join(__dirname, '..', 'vite.config.mts') });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  console.log(`Матикотик: ${url}`);
  const electron = require('electron');
  const env = { ...process.env, VITE_DEV_URL: url };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(electron, [path.join(__dirname, '..')], { stdio: 'inherit', env });
  child.on('exit', async (code) => {
    await server.close();
    process.exit(code ?? 0);
  });
})();
