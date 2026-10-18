/** Общий AudioContext и громкости для голоса, эффектов и музыки. */

let ac: AudioContext | null = null;
let master: GainNode;
export let sfxBus: GainNode;
export let musicBus: GainNode;
export let voiceBus: GainNode;

export function audio(): AudioContext {
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain();
    master.connect(ac.destination);
    sfxBus = ac.createGain();
    sfxBus.gain.value = 0.5;
    sfxBus.connect(master);
    musicBus = ac.createGain();
    musicBus.gain.value = 0.18;
    musicBus.connect(master);
    voiceBus = ac.createGain();
    voiceBus.gain.value = 1;
    voiceBus.connect(master);
  }
  return ac;
}

/** Браузер разрешает звук только после первого клика — вызываем при каждом нажатии. */
export function unlockAudio(): void {
  const c = audio();
  if (c.state === 'suspended') void c.resume();
}

/** Приглушить музыку, пока говорит голос. */
export function duckMusic(on: boolean): void {
  const c = audio();
  musicBus.gain.cancelScheduledValues(c.currentTime);
  musicBus.gain.setTargetAtTime(on ? 0.05 : 0.18, c.currentTime, 0.15);
}

let muted = false;
export function setMuted(m: boolean): void {
  muted = m;
  audio();
  master.gain.value = m ? 0 : 1;
}
export function isMuted(): boolean {
  return muted;
}
