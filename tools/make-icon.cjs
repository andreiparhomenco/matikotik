// npm run icon — рисует иконку игры (мордочка котика) в build/icon.png и electron/icon.png.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const draw = `
(() => {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.lineJoin = 'round';
  x.lineCap = 'round';
  // Фон
  const g = x.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#8fd3ff');
  g.addColorStop(1, '#3a8dde');
  x.beginPath(); x.roundRect(16, 16, S - 32, S - 32, 110); x.fillStyle = g; x.fill();
  const body = '#f6a03c', out = '#7b4a14', pink = '#ff9eb4';
  const tri = (p, fill, lw) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i+1]); x.closePath(); x.fillStyle = fill; x.fill(); if (lw) { x.lineWidth = lw; x.strokeStyle = out; x.stroke(); } };
  const ell = (cx, cy, rx, ry, fill, lw) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fillStyle = fill; x.fill(); if (lw) { x.lineWidth = lw; x.strokeStyle = out; x.stroke(); } };
  // Уши
  tri([120, 230, 140, 70, 240, 160], body, 14);
  tri([392, 230, 372, 70, 272, 160], body, 14);
  tri([145, 200, 155, 110, 215, 165], pink);
  tri([367, 200, 357, 110, 297, 165], pink);
  // Голова
  ell(256, 300, 170, 150, body, 14);
  // Полоски
  x.lineWidth = 12; x.strokeStyle = '#d9761c';
  [[226, 160, 226, 200], [256, 152, 256, 196], [286, 160, 286, 200]].forEach(([a, b, c2, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); });
  // Мордочка
  ell(256, 355, 80, 55, '#fff1d6');
  for (const ex of [196, 316]) {
    ell(ex, 285, 32, 40, '#ffffff', 8);
    ell(ex + 6, 290, 21, 29, '#2b2230');
    ell(ex + 13, 276, 9, 9, '#ffffff');
  }
  tri([236, 330, 276, 330, 256, 352], '#ff7a98', 0);
  x.lineWidth = 8; x.strokeStyle = '#5a3b40';
  x.beginPath(); x.moveTo(256, 352); x.quadraticCurveTo(240, 382, 222, 368); x.moveTo(256, 352); x.quadraticCurveTo(272, 382, 290, 368); x.stroke();
  x.globalAlpha = 0.5; ell(150, 345, 22, 16, pink); ell(362, 345, 22, 16, pink); x.globalAlpha = 1;
  // Плюсик-значок
  ell(420, 420, 62, 62, '#4cbf56', 0);
  x.lineWidth = 20; x.strokeStyle = '#ffffff';
  x.beginPath(); x.moveTo(420, 388); x.lineTo(420, 452); x.moveTo(388, 420); x.lineTo(452, 420); x.stroke();
  return c.toDataURL('image/png');
})()`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL('data:text/html,<html><body></body></html>');
  const url = await win.webContents.executeJavaScript(draw);
  const png = Buffer.from(url.split(',')[1], 'base64');
  const root = path.join(__dirname, '..');
  fs.mkdirSync(path.join(root, 'build'), { recursive: true });
  fs.writeFileSync(path.join(root, 'build', 'icon.png'), png);
  fs.writeFileSync(path.join(root, 'electron', 'icon.png'), png);
  console.log('Иконка готова: build/icon.png');
  app.quit();
});
