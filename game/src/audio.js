// NOVA DRIFT — audio.js
// One job: every sound in the game, synthesised with WebAudio oscillators
// and a tiny noise buffer. No audio files, no network. The context is
// created lazily on the first user gesture; every call is safe before that.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuf = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      const len = ctx.sampleRate * 0.4;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (muted || !ensure()) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted || !ensure()) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') void ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(880, 0.07, 'square', 0.10, 320);
    },
    explode(big = false) {
      noise(big ? 0.5 : 0.28, big ? 0.5 : 0.28, big ? 900 : 1600);
      tone(big ? 160 : 220, big ? 0.4 : 0.22, 'sawtooth', 0.16, 40);
    },
    pickup(hot = false) {
      tone(hot ? 660 : 520, 0.08, 'sine', 0.16, hot ? 1320 : 880);
      if (hot) tone(990, 0.1, 'sine', 0.12, 1760, 0.05);
    },
    hurt() {
      tone(180, 0.35, 'sawtooth', 0.3, 55);
      noise(0.3, 0.3, 700);
    },
    dash() {
      noise(0.16, 0.14, 3200);
      tone(300, 0.14, 'sine', 0.1, 720);
    },
    nova() {
      tone(120, 0.7, 'sine', 0.4, 1400);
      noise(0.6, 0.4, 2400);
    },
    graze() {
      tone(1500, 0.05, 'sine', 0.08, 2100);
    },
    waveStart() {
      tone(392, 0.12, 'triangle', 0.18);
      tone(523, 0.12, 'triangle', 0.18, undefined, 0.1);
      tone(659, 0.2, 'triangle', 0.18, undefined, 0.2);
    },
    gameOver() {
      tone(392, 0.25, 'triangle', 0.2, 370);
      tone(311, 0.25, 'triangle', 0.2, 294, 0.22);
      tone(233, 0.6, 'triangle', 0.22, 220, 0.44);
    },
  };
}
