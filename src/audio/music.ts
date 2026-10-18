import { audio, musicBus } from './context';

/** Негромкая фоновая музыка: простая весёлая мелодия, которая повторяется. */

export type Tune = 'happy' | 'cave' | 'none';

interface Pattern {
  bpm: number;
  melody: (number | null)[];
  bass: number[];
  wave: OscillatorType;
}

// Ноты в MIDI-номерах, null — пауза. Восемь долей на такт.
const PATTERNS: Record<Exclude<Tune, 'none'>, Pattern> = {
  happy: {
    bpm: 112,
    wave: 'triangle',
    melody: [
      72, null, 76, 79, 76, null, 74, 72,
      74, null, 77, 81, 79, null, 77, 74,
      72, null, 76, 79, 84, null, 81, 79,
      77, 76, 74, null, 72, null, null, null,
    ],
    bass: [48, 53, 48, 43],
  },
  cave: {
    bpm: 96,
    wave: 'sine',
    melody: [
      69, null, 72, null, 76, null, 74, 72,
      71, null, 74, null, 77, null, 76, 74,
      69, null, 72, 76, 81, null, 79, 76,
      74, 72, 71, null, 69, null, null, null,
    ],
    bass: [45, 50, 43, 40],
  },
};

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

let current: Tune = 'none';
let enabled = true;
let timer: number | null = null;
let step = 0;
let nextTime = 0;

function note(freq: number, t: number, dur: number, vol: number, type: OscillatorType): void {
  const c = audio();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(musicBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function tick(): void {
  if (current === 'none') return;
  const p = PATTERNS[current];
  const c = audio();
  const stepDur = 60 / p.bpm / 2;
  while (nextTime < c.currentTime + 0.3) {
    const m = p.melody[step % p.melody.length];
    if (m !== null) note(NOTE(m), nextTime, stepDur * 1.6, 0.35, p.wave);
    if (step % 4 === 0) {
      const b = p.bass[Math.floor(step / 8) % p.bass.length];
      note(NOTE(b), nextTime, stepDur * 3.5, 0.3, 'sine');
    }
    step++;
    nextTime += stepDur;
  }
}

export const music = {
  play(tune: Tune): void {
    if (tune === current) return;
    current = tune;
    step = 0;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    if (tune === 'none' || !enabled) return;
    nextTime = audio().currentTime + 0.1;
    timer = window.setInterval(tick, 100);
  },

  setEnabled(on: boolean): void {
    enabled = on;
    const t = current;
    current = 'none';
    if (on) music.play(t === 'none' ? 'happy' : t);
    else {
      if (timer !== null) clearInterval(timer);
      timer = null;
      current = t;
    }
  },
};
