// Автоматическая проверка игры: electron tools/playtest.cjs <папка-для-снимков> [сценарий ...]
// Проходит этапы, отвечая на задания, и сохраняет снимки экрана. Нужна собранная папка dist.
const { app, BrowserWindow, protocol, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const DIST = path.join(__dirname, '..', 'dist');
const [outArg, ...wanted] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const outDir = path.resolve(outArg || path.join(__dirname, '..', 'shots'));

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let win;
const errors = [];

async function js(code) {
  return win.webContents.executeJavaScript(code, true);
}
async function shot(name) {
  const img = await win.webContents.capturePage();
  const file = path.join(outDir, `play-${name}.png`);
  fs.writeFileSync(file, img.toPNG());
  console.log(`  снимок ${file}`);
}
async function scenes() {
  return js('window.__matikotik ? window.__matikotik.scene() : []');
}
async function open(scene, stage, tier = 1) {
  await win.loadURL(`app://game/index.html?scene=${scene}&stage=${stage}&tier=${tier}`);
  await sleep(1500);
}
async function key(code, down = true) {
  win.webContents.sendInputEvent({ type: down ? 'keyDown' : 'keyUp', keyCode: code });
}
async function press(code, ms = 80) {
  await key(code, true);
  await sleep(ms);
  await key(code, false);
}
async function click(x, y) {
  win.webContents.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
  await sleep(60);
  win.webContents.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 });
}
/** Отвечаем правильно, пока не появится экран итогов. */
async function playUntilResult(timeoutMs = 120000, everyMs = 900) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const s = await scenes();
    if (s.includes('Result')) return true;
    await js('window.__matikotik && window.__matikotik.answer(true)');
    await sleep(everyMs);
  }
  return false;
}
function check(name, ok) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) process.exitCode = 1;
}

const SCENARIOS = {
  async voice() {
    await open('Title', 0);
    const ms = await js("window.__matikotik.say(['q_solve', 'n100', 'n20', 'n3', 'w_plus', 'n7'])");
    check(`фраза «Сколько будет сто двадцать три плюс семь» звучит ${ms} мс`, ms > 1500 && ms < 8000);
    const vlist = await js("fetch('voice-tts/n100.wav').then(r => r.status)");
    check(`файл озвучки доступен (HTTP ${vlist})`, vlist === 200);
  },
  async flow() {
    await win.loadURL('app://game/index.html');
    await js('localStorage.clear()');
    await win.loadURL('app://game/index.html');
    await sleep(2500);
    await click(700, 470); // «Играть!»
    await sleep(2000);
    check('после «Играть» открылась карта', (await scenes()).includes('Map'));
    await click(110, 430); // этап «Дом»
    await sleep(2500);
    check('открылся беговой уровень', (await scenes()).includes('Runner'));
    await sleep(9000);
    await shot('runner-task');
    await js('window.__matikotik.answer(false)');
    await sleep(700);
    await js('window.__matikotik.answer(false)');
    await sleep(900);
    await shot('runner-hint');
    check('дошли до итогов', await playUntilResult());
    await sleep(2500);
    await shot('result');
    const save = JSON.parse(await js("localStorage.getItem('matikotik.save.v1')"));
    check(`открыт второй этап (unlocked=${save.unlocked})`, save.unlocked === 2);
    check(`звёзды за «Дом»: ${save.stars.home}`, save.stars.home >= 1);
    check(`рыбки собраны: ${save.fish}`, save.fish > 0);
  },
  async columns() {
    await open('Columns', 4, 2);
    await sleep(3000);
    await shot('columns-1');
    check('Город Столбиков пройден', await playUntilResult(90000, 1800));
  },
  async build() {
    await open('Columns', 4, 4);
    await sleep(3000);
    await js('window.__matikotik.answer(true)');
    await sleep(2200);
    await js('window.__matikotik.answer(true)');
    await sleep(2200);
    await shot('columns-build');
    await js('window.__matikotik.answer(false)');
    await sleep(800);
    await js('window.__matikotik.answer(false)');
    await sleep(800);
    await shot('columns-build-hint');
  },
  async jump() {
    await open('ColumnJump', 5, 3);
    await sleep(3000);
    await js('window.__matikotik.answer(false)');
    await sleep(900);
    await shot('jump-wrong');
    await sleep(1500);
    check('Прыжки пройдены', await playUntilResult(90000, 2500));
  },
  async hide() {
    await open('HideSeek', 6, 4);
    await sleep(4500);
    await js('window.__matikotik.answer(false)');
    await sleep(600);
    await js('window.__matikotik.answer(false)');
    await sleep(900);
    await shot('hide-hint');
    await js('window.__matikotik.answer(true)');
    await sleep(700);
    await shot('hide-found');
    check('Прятки пройдены', await playUntilResult(90000, 2500));
  },
  async bowling() {
    await open('Bowling', 7, 1);
    await sleep(2500);
    await press('Space');
    await sleep(900);
    await shot('bowling-roll');
    await sleep(3500);
    await shot('bowling-question');
    for (let i = 0; i < 12; i++) {
      if ((await scenes()).includes('Result')) break;
      await js('window.__matikotik.answer(true)');
      await sleep(2000);
      await press('Space');
      await sleep(4200);
    }
    check('Боулинг пройден', (await scenes()).includes('Result'));
    await open('Bowling', 7, 3);
    await sleep(2500);
    await press('Space');
    await sleep(4500);
    await shot('bowling-points');
  },
  async elevator() {
    await open('Elevator', 8, 3);
    await sleep(3000);
    await js('window.__matikotik.answer(true)');
    await sleep(1500);
    await shot('elevator-ride');
    check('Лифт пройден', await playUntilResult(90000, 2500));
  },
  async dragon() {
    await open('Dragon', 9, 2);
    await sleep(10000);
    await key('Right', true);
    await sleep(700);
    await key('Right', false);
    await press('Space');
    await sleep(300);
    await shot('dragon-jump');
    await js('window.__matikotik.answer(false)'); // круглый — дракон растёт
    await sleep(1800);
    await shot('dragon-grow');
    for (let i = 0; i < 10; i++) {
      if ((await scenes()).includes('Result')) break;
      await js('window.__matikotik.answer(true)');
      await sleep(1500);
      if (i === 2) await shot('dragon-small');
    }
    await sleep(1200);
    await shot('dragon-win');
    let ok = false;
    for (let i = 0; i < 12 && !ok; i++) {
      ok = (await scenes()).includes('Result');
      await sleep(500);
    }
    check('Дракон побеждён', ok);
  },
  async wardrobe() {
    await win.loadURL('app://game/index.html');
    await js("localStorage.setItem('matikotik.save.v1', JSON.stringify({fish: 100, unlocked: 10}))");
    await open('Wardrobe', 0);
    await sleep(1500);
    await click(1010, 505); // корона… или что окажется в 3-м ряду
    await sleep(800);
    await click(605, 505); // очки
    await sleep(800);
    await click(470, 175); // рыжий
    await sleep(1000);
    await shot('wardrobe-bought');
    const save = JSON.parse(await js("localStorage.getItem('matikotik.save.v1')"));
    check(`покупки сохранены: ${save.owned.join(', ')}`, save.owned.length >= 2);
    await open('Map', 0);
    await sleep(1500);
    await shot('map-all-open');
  },
};

app.whenReady().then(async () => {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    return net.fetch(pathToFileURL(path.join(DIST, decodeURIComponent(pathname))).toString());
  });
  fs.mkdirSync(outDir, { recursive: true });
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    show: false,
    webPreferences: { autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: false, offscreen: true },
  });
  win.webContents.setFrameRate(30);
  win.webContents.on('console-message', (e) => {
    if ((e.level === 'error' || e.level === 'warning') && !/Content-Security-Policy|Security Warning/.test(e.message)) {
      errors.push(e.message);
      console.log(`  [консоль] ${e.message}`);
    }
  });
  const names = wanted.length ? wanted : Object.keys(SCENARIOS);
  for (const n of names) {
    console.log(`== ${n}`);
    try {
      await SCENARIOS[n]();
    } catch (e) {
      check(`${n}: ${e.message}`, false);
    }
  }
  check(`ошибок в консоли: ${errors.length}`, errors.length === 0);
  app.quit();
});
