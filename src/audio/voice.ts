import manifest, { tts } from 'virtual:voice-manifest';
import { PHRASES } from '../data/phrases';
import { audio, duckMusic, isMuted, voiceBus } from './context';

/**
 * Голос игры. Порядок выбора:
 *  1. Все кусочки фразы записаны Варей (public/voice) — играем её записи.
 *  2. Иначе, если есть временная озвучка голосом Windows (public/voice-tts) — играем её.
 *  3. Иначе — системный голос браузера, если он есть.
 */

type Source = 'voice' | 'voice-tts';

const recorded = new Set<string>(manifest);
const ttsClips = new Set<string>(tts);
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const versions = new Map<string, number>();
let generation = 0;
let activeSources: AudioBufferSourceNode[] = [];

/** Убрать тишину в начале и в конце, чтобы кусочки чисел звучали слитно. */
function trim(buf: AudioBuffer): AudioBuffer {
  const data = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
  const thr = Math.max(0.005, peak * 0.04);
  let start = 0;
  while (start < data.length && Math.abs(data[start]) < thr) start++;
  let end = data.length - 1;
  while (end > start && Math.abs(data[end]) < thr) end--;
  const pad = Math.floor(buf.sampleRate * 0.03);
  start = Math.max(0, start - pad);
  end = Math.min(data.length, end + pad);
  if (end - start < 10 || (start === 0 && end === data.length)) return buf;
  const out = audio().createBuffer(buf.numberOfChannels, end - start, buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) out.copyToChannel(buf.getChannelData(ch).subarray(start, end), ch);
  return out;
}

function load(id: string, source: Source): Promise<AudioBuffer | null> {
  const key = `${source}/${id}`;
  let p = buffers.get(key);
  if (!p) {
    p = fetch(`${key}.wav?v=${versions.get(id) ?? 0}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((data) => audio().decodeAudioData(data))
      .then(trim)
      .catch(() => null);
    buffers.set(key, p);
  }
  return p;
}

let ruVoice: SpeechSynthesisVoice | null = null;
function pickVoice(): void {
  const all = window.speechSynthesis?.getVoices() ?? [];
  ruVoice = all.find((v) => v.lang.toLowerCase().startsWith('ru')) ?? null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
}

export function textOf(parts: string[]): string {
  let text = parts.map((id) => PHRASES[id] ?? id).join(' ');
  text = text.replace(/\s+([,.!?])/g, '$1');
  if (!/[.!?]$/.test(text)) text += parts[0]?.startsWith('q_') || parts[0]?.startsWith('e_') ? '?' : '.';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function speakTTS(text: string, gen: number): Promise<void> {
  const synth = window.speechSynthesis;
  if (!synth || !ruVoice) return Promise.resolve();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = ruVoice;
    u.lang = 'ru-RU';
    u.rate = 0.95;
    u.pitch = 1.15;
    const done = () => resolve();
    u.onend = done;
    u.onerror = done;
    // Страховка, если событие окончания не придёт.
    setTimeout(done, 400 + text.length * 120);
    if (gen === generation) synth.speak(u);
    else resolve();
  });
}

async function playClips(ids: string[], source: Source, gen: number): Promise<void> {
  const list = await Promise.all(ids.map((id) => load(id, source)));
  if (gen !== generation) return;
  if (list.some((b) => !b)) {
    await speakTTS(textOf(ids), gen);
    return;
  }
  const c = audio();
  let t = c.currentTime + 0.05;
  const sources: AudioBufferSourceNode[] = [];
  for (const buf of list as AudioBuffer[]) {
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(voiceBus);
    src.start(t);
    sources.push(src);
    t += buf.duration + 0.05;
  }
  activeSources = sources;
  await new Promise<void>((resolve) => setTimeout(resolve, (t - c.currentTime) * 1000));
}

export const voice = {
  /** Сказать фразу из кусочков. Предыдущая фраза прерывается. Промис завершается, когда фраза сказана. */
  async say(parts: string[]): Promise<void> {
    voice.stop();
    const gen = generation;
    if (isMuted() || parts.length === 0) return;
    duckMusic(true);
    try {
      if (parts.every((id) => recorded.has(id))) await playClips(parts, 'voice', gen);
      else if (parts.every((id) => ttsClips.has(id))) await playClips(parts, 'voice-tts', gen);
      else await speakTTS(textOf(parts), gen);
    } finally {
      if (gen === generation) duckMusic(false);
    }
  },

  stop(): void {
    generation++;
    for (const s of activeSources) {
      try {
        s.stop();
      } catch {
        // уже остановлен
      }
    }
    activeSources = [];
    window.speechSynthesis?.cancel();
  },

  isRecorded(id: string): boolean {
    return recorded.has(id);
  },

  /** Студия записи сообщает о новой записи — сбрасываем кэш, чтобы сразу слышать новую версию. */
  markRecorded(id: string): void {
    recorded.add(id);
    versions.set(id, Date.now());
    buffers.delete(`voice/${id}`);
  },
};
