import { audio, sfxBus } from './context';

/** Звуковые эффекты, синтезированные на лету — без файлов. */

type Wave = OscillatorType;

function tone(freq: number, dur: number, opts: { type?: Wave; to?: number; vol?: number; delay?: number } = {}): void {
  const c = audio();
  const t = c.currentTime + (opts.delay ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  const vol = opts.vol ?? 0.3;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(sfxBus);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

let noiseBuf: AudioBuffer | null = null;
function noise(dur: number, opts: { from?: number; to?: number; vol?: number; delay?: number; q?: number } = {}): void {
  const c = audio();
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = c.currentTime + (opts.delay ?? 0);
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = opts.q ?? 1;
  f.frequency.setValueAtTime(opts.from ?? 1200, t);
  if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  const g = c.createGain();
  const vol = opts.vol ?? 0.3;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(sfxBus);
  src.start(t);
  src.stop(t + dur + 0.05);
}

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export const sfx = {
  click: () => tone(660, 0.07, { type: 'triangle', vol: 0.25 }),
  hover: () => tone(880, 0.04, { type: 'sine', vol: 0.06 }),
  jump: () => tone(320, 0.18, { type: 'square', to: 760, vol: 0.08 }),
  land: () => noise(0.08, { from: 400, vol: 0.15 }),
  fish: () => {
    tone(NOTE(84), 0.08, { type: 'square', vol: 0.07 });
    tone(NOTE(91), 0.14, { type: 'square', vol: 0.07, delay: 0.07 });
  },
  correct: () => {
    [72, 76, 79, 84].forEach((n, i) => tone(NOTE(n), 0.22, { type: 'triangle', vol: 0.22, delay: i * 0.08 }));
  },
  wrong: () => {
    tone(NOTE(60), 0.18, { type: 'triangle', vol: 0.2 });
    tone(NOTE(55), 0.28, { type: 'triangle', vol: 0.2, delay: 0.16 });
  },
  bump: () => {
    tone(140, 0.2, { type: 'sine', to: 60, vol: 0.35 });
    noise(0.12, { from: 600, vol: 0.12 });
  },
  pop: () => tone(400, 0.12, { type: 'sine', to: 1000, vol: 0.25 }),
  whoosh: () => noise(0.35, { from: 300, to: 3000, vol: 0.12, q: 3 }),
  fire: () => {
    noise(0.9, { from: 500, to: 2500, vol: 0.35, q: 0.7 });
    tone(90, 0.8, { type: 'sawtooth', to: 60, vol: 0.06 });
  },
  warn: () => {
    tone(NOTE(62), 0.15, { type: 'square', vol: 0.06 });
    tone(NOTE(62), 0.15, { type: 'square', vol: 0.06, delay: 0.25 });
  },
  roar: () => {
    tone(110, 0.6, { type: 'sawtooth', to: 70, vol: 0.12 });
    noise(0.6, { from: 800, to: 200, vol: 0.18 });
  },
  grow: () => tone(200, 0.5, { type: 'sawtooth', to: 500, vol: 0.08 }),
  shrink: () => tone(900, 0.5, { type: 'triangle', to: 200, vol: 0.2 }),
  hit: () => noise(0.15, { from: 2000, vol: 0.3 }),
  roll: () => noise(1.6, { from: 250, to: 180, vol: 0.25, q: 2 }),
  pins: () => {
    for (let i = 0; i < 6; i++) noise(0.07, { from: 3000, vol: 0.18, delay: i * 0.05 + Math.random() * 0.04 });
  },
  ding: () => {
    tone(NOTE(88), 0.9, { type: 'sine', vol: 0.18 });
    tone(NOTE(84), 1.1, { type: 'sine', vol: 0.15, delay: 0.25 });
  },
  hum: () => tone(70, 1.2, { type: 'sawtooth', vol: 0.03 }),
  win: () => {
    [67, 72, 76, 79, 76, 79, 84].forEach((n, i) =>
      tone(NOTE(n), i === 6 ? 0.6 : 0.16, { type: 'triangle', vol: 0.22, delay: i * 0.13 }),
    );
  },
  star: () => tone(NOTE(96), 0.3, { type: 'sine', vol: 0.15 }),
  firework: () => {
    noise(0.5, { from: 4000, to: 300, vol: 0.2 });
    tone(NOTE(100), 0.2, { type: 'sine', vol: 0.05, delay: 0.05 });
  },
};
