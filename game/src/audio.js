// Tiny WebAudio synth for SFX/music cues. No external assets.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let startedMusic = false;
  let musicTimer = null;

  function ensure() {
    if (ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }

  function resume() {
    ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone({ freq = 440, endFreq = freq, dur = 0.12, type = 'square', vol = 0.12, when = 0, attack = 0.01, release = 0.05 }) {
    if (!ctx || !master || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + release);
  }

  function noise({ dur = 0.12, vol = 0.08, when = 0, hp = 800 }) {
    if (!ctx || !master || muted) return;
    const t0 = ctx.currentTime + when;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = hp;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  function seq(notes, base = {}) {
    let t = 0;
    for (const n of notes) {
      tone({ ...base, ...n, when: (base.when || 0) + t });
      t += n.gap ?? n.dur ?? 0.1;
    }
  }

  function startMusic() {
    if (startedMusic) return;
    ensure();
    if (!ctx) return;
    startedMusic = true;
    const melody = [330, 392, 494, 392, 440, 523, 494, 392];
    const bass = [165, 165, 196, 196, 147, 147, 196, 196];
    let step = 0;
    musicTimer = setInterval(() => {
      if (!ctx || muted) return;
      const m = melody[step % melody.length];
      const b = bass[step % bass.length];
      tone({ freq: m, endFreq: m * 0.99, dur: 0.16, type: 'triangle', vol: 0.035, when: 0 });
      tone({ freq: b, endFreq: b, dur: 0.18, type: 'square', vol: 0.02, when: 0 });
      if (step % 4 === 0) noise({ dur: 0.04, vol: 0.015, hp: 1800 });
      step++;
    }, 220);
  }

  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    startedMusic = false;
  }

  return {
    unlock() { resume(); startMusic(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    sfx(name) {
      resume();
      if (!ctx || muted) return;
      switch (name) {
        case 'start':
          seq([
            { freq: 330, endFreq: 330, dur: 0.08, gap: 0.1, type: 'square', vol: 0.08 },
            { freq: 330, endFreq: 330, dur: 0.08, gap: 0.1, type: 'square', vol: 0.08 },
            { freq: 330, endFreq: 330, dur: 0.08, gap: 0.12, type: 'square', vol: 0.08 },
            { freq: 660, endFreq: 990, dur: 0.22, gap: 0.1, type: 'sawtooth', vol: 0.09 },
          ]);
          break;
        case 'pickup':
          seq([
            { freq: 660, endFreq: 880, dur: 0.07, gap: 0.06, type: 'triangle', vol: 0.1 },
            { freq: 990, endFreq: 1320, dur: 0.1, gap: 0.05, type: 'triangle', vol: 0.09 },
          ]);
          noise({ dur: 0.04, vol: 0.03, hp: 2000 });
          break;
        case 'boost':
          tone({ freq: 180, endFreq: 720, dur: 0.28, type: 'sawtooth', vol: 0.1 });
          noise({ dur: 0.18, vol: 0.05, hp: 600 });
          break;
        case 'hit':
          tone({ freq: 180, endFreq: 60, dur: 0.18, type: 'square', vol: 0.1 });
          noise({ dur: 0.12, vol: 0.08, hp: 400 });
          break;
        case 'lap':
          seq([
            { freq: 523, endFreq: 660, dur: 0.08, gap: 0.07, type: 'triangle', vol: 0.09 },
            { freq: 784, endFreq: 990, dur: 0.12, gap: 0.06, type: 'triangle', vol: 0.09 },
          ]);
          break;
        case 'finish':
          seq([
            { freq: 523, endFreq: 523, dur: 0.1, gap: 0.1, type: 'triangle', vol: 0.09 },
            { freq: 659, endFreq: 659, dur: 0.1, gap: 0.1, type: 'triangle', vol: 0.09 },
            { freq: 784, endFreq: 784, dur: 0.12, gap: 0.12, type: 'triangle', vol: 0.09 },
            { freq: 1046, endFreq: 1318, dur: 0.28, gap: 0.1, type: 'sawtooth', vol: 0.08 },
          ]);
          break;
        case 'count':
          tone({ freq: 440, endFreq: 440, dur: 0.08, type: 'square', vol: 0.07 });
          break;
        default:
          break;
      }
    },
  };
}
