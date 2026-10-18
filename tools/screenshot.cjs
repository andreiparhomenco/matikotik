// Снимки экранов для проверки: electron tools/screenshot.cjs [папка] [Сцена,этап,уровень,задержка ...]
// По умолчанию снимает все сцены из собранной папки dist.
const { app, BrowserWindow, protocol, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const DIST = path.join(__dirname, '..', 'dist');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const outDir = path.resolve(args[0] || path.join(__dirname, '..', 'shots'));
const shots = args.slice(1).length
  ? args.slice(1)
  : [
      'Title',
      'Map',
      'Runner,0,1,4500',
      'Runner,1,1,4500',
      'Runner,2,1,4500',
      'Runner,3,2,4500',
      'Columns,4,1',
      'ColumnJump,5,3',
      'HideSeek,6,2',
      'Bowling,7,1',
      'Elevator,8,3',
      'Dragon,9,2',
      'Wardrobe',
      'Studio',
    ];

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

app.whenReady().then(async () => {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    return net.fetch(pathToFileURL(path.join(DIST, decodeURIComponent(pathname))).toString());
  });
  fs.mkdirSync(outDir, { recursive: true });
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    show: false,
    webPreferences: { autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: false, offscreen: true },
  });
  win.webContents.setFrameRate(30);
  win.webContents.on('console-message', (e) => {
    const { level, message } = e;
    if (level === 'error' || level === 'warning' || /error/i.test(message)) console.log(`[console] ${message}`);
  });
  for (const spec of shots) {
    const [scene, stage = '0', tier = '1', delay = '3000'] = spec.split(',');
    const url = `app://game/index.html?scene=${scene}&stage=${stage}&tier=${tier}`;
    await win.loadURL(url);
    await new Promise((r) => setTimeout(r, Number(delay)));
    const img = await win.webContents.capturePage();
    const file = path.join(outDir, `${scene}-${stage}-t${tier}-${delay}.png`);
    fs.writeFileSync(file, img.toPNG());
    console.log(`снимок: ${file}`);
  }
  app.quit();
});
