// Procedural WebAudio sounds: no audio files, everything is
// synthesised at run time, so the game stays offline and small.
// The context is created on the first user gesture; headless runs
// (screenshots) simply stay silent.
export function createSoundBank() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.25;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass, delay = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // The turkey's own voice: three fast low gobbles.
    gobble() {
      tone(180, 0.09, 'square', 0.5, 120);
      tone(150, 0.09, 'square', 0.5, 110, 0.1);
      tone(200, 0.12, 'square', 0.5, 130, 0.2);
    },
    pickup() {
      tone(660, 0.08, 'sine', 0.5, 990);
    },
    goldPickup() {
      tone(660, 0.08, 'sine', 0.5, 990);
      tone(880, 0.1, 'sine', 0.5, 1320, 0.08);
      tone(1320, 0.14, 'sine', 0.4, 1760, 0.16);
    },
    // Two-tone alarm when the farmer spots the turkey.
    alarm() {
      tone(520, 0.12, 'sawtooth', 0.4, 520);
      tone(780, 0.12, 'sawtooth', 0.4, 780, 0.13);
    },
    whoosh() {
      noise(0.18, 0.35, 1800);
    },
    thud() {
      tone(90, 0.15, 'sine', 0.7, 45);
      noise(0.08, 0.25, 400);
    },
    dash() {
      noise(0.12, 0.2, 3200);
    },
    stageClear() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.45, f, i * 0.09));
    },
    fanfare() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.5, f, i * 0.11));
      tone(262, 0.5, 'sine', 0.3, 262, 0.1);
    },
    caught() {
      tone(392, 0.2, 'sawtooth', 0.4, 370);
      tone(311, 0.25, 'sawtooth', 0.4, 294, 0.2);
      tone(233, 0.5, 'sawtooth', 0.35, 220, 0.45);
    },
    click() {
      tone(880, 0.05, 'sine', 0.35, 880);
    },
  };
}
