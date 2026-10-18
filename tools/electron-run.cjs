// Запуск Electron-скрипта из npm. VS Code иногда передаёт ELECTRON_RUN_AS_NODE=1,
// из-за чего Electron стартует как обычный Node — убираем эту переменную.
const { spawn } = require('node:child_process');
const electron = require('electron');

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, process.argv.slice(2), { stdio: 'inherit', env });
child.on('exit', (code) => process.exit(code ?? 0));
