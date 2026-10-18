// npm run tts — временная озвучка всех фраз голосом Windows (Microsoft Irina) в public/voice-tts.
// Варины записи из public/voice всегда важнее: эти файлы звучат, только пока фраза не записана.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHRASES } from '../src/data/phrases.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'voice-tts');
fs.mkdirSync(outDir, { recursive: true });

const force = process.argv.includes('--force');
const todo = Object.entries(PHRASES).filter(([id]) => force || !fs.existsSync(path.join(outDir, `${id}.wav`)));
if (todo.length === 0) {
  console.log('Все фразы уже озвучены. Чтобы переделать: npm run tts -- --force');
  process.exit(0);
}

const list = path.join(os.tmpdir(), 'matikotik-tts.json');
fs.writeFileSync(list, JSON.stringify(todo.map(([id, text]) => ({ id, text }))), 'utf8');

const ps = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$ru = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq 'ru-RU' } | Select-Object -First 1
if (-not $ru) { Write-Error 'В Windows не установлен русский голос (Параметры → Время и язык → Речь).' }
$s.SelectVoice($ru.VoiceInfo.Name)
$s.Rate = 0
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$items = Get-Content -Raw -Encoding UTF8 '${list.replace(/\\/g, '\\\\')}' | ConvertFrom-Json
foreach ($it in $items) {
  $s.SetOutputToWaveFile((Join-Path '${outDir.replace(/\\/g, '\\\\')}' ($it.id + '.wav')), $fmt)
  $s.Speak($it.text)
}
$s.SetOutputToNull()
Write-Output ("Голос: " + $ru.VoiceInfo.Name + ", фраз: " + $items.Count)
`;
const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8' });
process.stdout.write(r.stdout ?? '');
process.stderr.write(r.stderr ?? '');
fs.rmSync(list, { force: true });
process.exit(r.status ?? 1);
