import { audio } from './context';

/** Запись с микрофона для Студии: обрезка тишины, выравнивание громкости, WAV. */

let stream: MediaStream | null = null;
let recorder: MediaRecorder | null = null;
let chunks: Blob[] = [];

export async function startRecording(): Promise<void> {
  if (!stream) {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
  }
  chunks = [];
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
  recorder.start();
}

export function isRecording(): boolean {
  return recorder?.state === 'recording';
}

/** Остановить запись и получить готовый WAV. */
export function stopRecording(): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!recorder) {
      reject(new Error('no recorder'));
      return;
    }
    recorder.onstop = async () => {
      try {
        const raw = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' });
        const decoded = await audio().decodeAudioData(await raw.arrayBuffer());
        resolve(encodeWav(await process(decoded)));
      } catch (e) {
        reject(e);
      }
    };
    recorder.stop();
  });
}

const RATE = 24000;

async function process(buf: AudioBuffer): Promise<Float32Array> {
  // Переводим в моно 24 кГц
  const len = Math.ceil(buf.duration * RATE);
  const off = new OfflineAudioContext(1, Math.max(1, len), RATE);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start();
  const mono = (await off.startRendering()).getChannelData(0);

  // Обрезаем тишину в начале и в конце
  const win = Math.floor(RATE * 0.01);
  const rms = (i: number) => {
    let s = 0;
    for (let k = i; k < Math.min(mono.length, i + win); k++) s += mono[k] * mono[k];
    return Math.sqrt(s / win);
  };
  let peak = 0;
  for (let i = 0; i < mono.length; i++) peak = Math.max(peak, Math.abs(mono[i]));
  const threshold = Math.max(0.01, peak * 0.08);
  let start = 0;
  while (start < mono.length - win && rms(start) < threshold) start += win;
  let end = mono.length - win;
  while (end > start && rms(end) < threshold) end -= win;
  const pad = Math.floor(RATE * 0.06);
  start = Math.max(0, start - pad);
  end = Math.min(mono.length, end + win + pad);
  const out = mono.slice(start, Math.max(start + 1, end));

  // Громкость: пик до 0.9, мягкие края
  const gain = peak > 0 ? 0.9 / peak : 1;
  const fade = Math.min(Math.floor(RATE * 0.015), Math.floor(out.length / 4));
  for (let i = 0; i < out.length; i++) {
    let g = gain;
    if (i < fade) g *= i / fade;
    if (i > out.length - fade) g *= (out.length - i) / fade;
    out[i] = Math.max(-1, Math.min(1, out[i] * g));
  }
  return out;
}

function encodeWav(samples: Float32Array): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const str = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  str(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, samples[i] * 0x7fff, true);
  return new Blob([buffer], { type: 'audio/wav' });
}

export async function saveRecording(id: string, wav: Blob): Promise<boolean> {
  try {
    const r = await fetch(`/__voice/save?id=${encodeURIComponent(id)}`, { method: 'POST', body: wav });
    return r.ok;
  } catch {
    return false;
  }
}
