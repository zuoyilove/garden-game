// Synthesised sound effects: no audio files, everything is WebAudio oscillators
// and filtered noise, built on the first user gesture. Silent when muted or
// when the browser has no audio (headless screenshots included).
const sounds = {
  plant() {
    return [
      { type: 'sine', from: 520, to: 240, dur: 0.12, gain: 0.16 },
    ];
  },
  water() {
    return [{ type: 'noise', dur: 0.28, gain: 0.12, filter: 1400 }];
  },
  harvest() {
    return [
      { type: 'triangle', from: 660, to: 660, dur: 0.09, gain: 0.16 },
      { type: 'triangle', from: 880, to: 880, dur: 0.12, gain: 0.16, at: 0.08 },
      { type: 'triangle', from: 1320, to: 1320, dur: 0.16, gain: 0.12, at: 0.16 },
    ];
  },
  coin() {
    return [
      { type: 'sine', from: 1180, to: 1180, dur: 0.08, gain: 0.12 },
      { type: 'sine', from: 1560, to: 1560, dur: 0.14, gain: 0.1, at: 0.07 },
    ];
  },
  pest() {
    return [{ type: 'sawtooth', from: 180, to: 90, dur: 0.16, gain: 0.08 }];
  },
  shoo() {
    return [{ type: 'sine', from: 300, to: 700, dur: 0.1, gain: 0.12 }];
  },
  error() {
    return [{ type: 'square', from: 160, to: 120, dur: 0.12, gain: 0.07 }];
  },
  dawn() {
    return [
      { type: 'sine', from: 392, to: 392, dur: 0.22, gain: 0.1 },
      { type: 'sine', from: 523, to: 523, dur: 0.3, gain: 0.1, at: 0.14 },
    ];
  },
};

export function createAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
      const length = Math.floor(context.sampleRate * 0.5);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      context = null;
    }
    return context;
  }

  function playTone(note, when) {
    const start = when;
    if (note.type === 'noise') {
      const source = context.createBufferSource();
      source.buffer = noiseBuffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = note.filter || 1000;
      const gain = context.createGain();
      gain.gain.setValueAtTime(note.gain, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);
      source.connect(filter).connect(gain).connect(context.destination);
      source.start(start);
      source.stop(start + note.dur + 0.02);
      return;
    }
    const osc = context.createOscillator();
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.from, start);
    if (note.to !== note.from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, note.to), start + note.dur);
    const gain = context.createGain();
    gain.gain.setValueAtTime(note.gain, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);
    osc.connect(gain).connect(context.destination);
    osc.start(start);
    osc.stop(start + note.dur + 0.02);
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    play(name) {
      if (muted || !sounds[name]) return;
      const ctx = ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      for (const note of sounds[name]()) playTone(note, now + (note.at || 0));
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
