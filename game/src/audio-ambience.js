// Suara ambience WebAudio: ombak, angin, bel mercusuar, klik lever, sukses.
// Semua disintesis, tanpa file suara dan tanpa network.
export function createAudioAmbience() {
  let context = null;
  let master = null;
  let muted = false;
  let waveGain = null;
  let windGain = null;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);
    startOceanLoop();
    startWindLoop();
    return true;
  }

  function noiseBuffer(seconds) {
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.035 * white) / 1.035;
      data[i] = last * 3.4;
    }
    return buffer;
  }

  function startOceanLoop() {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(4);
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    waveGain = context.createGain();
    waveGain.gain.value = 0.16;
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.075;
    lfo.connect(lfoGain);
    lfoGain.connect(waveGain.gain);
    source.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(master);
    source.start();
    lfo.start();
  }

  function startWindLoop() {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(3);
    source.loop = true;
    source.playbackRate.value = 0.72;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 760;
    filter.Q.value = 0.65;
    windGain = context.createGain();
    windGain.gain.value = 0.035;
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(windGain.gain);
    source.connect(filter);
    filter.connect(windGain);
    windGain.connect(master);
    source.start();
    lfo.start();
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (!ensureContext()) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    setStormIntensity(intensity) {
      if (!context) return;
      if (windGain) windGain.gain.value = 0.035 + intensity * 0.11;
      if (waveGain) waveGain.gain.value = 0.16 + intensity * 0.10;
    },
    clickLever() { tone(190, 0.12, 'square', 0.10, 90); tone(720, 0.07, 'triangle', 0.06); },
    pickupCan() { tone(330, 0.14, 'triangle', 0.12, 440); },
    pourFuel() { tone(150, 0.5, 'sawtooth', 0.045, 95); },
    wheelHit(good) {
      if (good) { tone(660, 0.18, 'sine', 0.14); tone(990, 0.22, 'sine', 0.10); }
      else tone(140, 0.22, 'square', 0.09, 95);
    },
    lighthouseBell() {
      tone(523, 1.5, 'sine', 0.20);
      tone(784, 1.25, 'sine', 0.12);
      tone(1046, 1.0, 'sine', 0.07);
      setTimeout(() => tone(392, 1.7, 'sine', 0.16), 260);
    },
    discovery() { tone(880, 0.2, 'sine', 0.12); setTimeout(() => tone(1318, 0.3, 'sine', 0.10), 120); },
    boardBoat() { tone(240, 0.18, 'triangle', 0.12, 320); },
    stormRumble() { tone(58, 1.6, 'sawtooth', 0.13, 42); },
    victory() {
      [523, 659, 784, 1046].forEach((note, i) => {
        setTimeout(() => tone(note, 0.65, 'triangle', 0.15), i * 190);
      });
    },
    defeat() {
      [392, 330, 262, 196].forEach((note, i) => {
        setTimeout(() => tone(note, 0.7, 'triangle', 0.13), i * 240);
      });
    },
  };
}
