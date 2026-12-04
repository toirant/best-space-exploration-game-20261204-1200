// VOIDLIGHT — synthesized sound, no audio files.
// A tiny WebAudio kit: blips for scans, a chime for discoveries, a low
// thump for asteroid hits. Starts on the first user gesture.

export function makeAudio() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    scan() { tone(880, 0.18, 'sine', 0.12, 1320); },
    discover() {
      tone(523, 0.14, 'triangle', 0.14);
      setTimeout(() => tone(784, 0.22, 'triangle', 0.14), 110);
      setTimeout(() => tone(1046, 0.3, 'triangle', 0.12), 230);
    },
    harvest() { tone(392, 0.12, 'square', 0.06, 587); },
    dock() { tone(330, 0.2, 'sine', 0.1, 440); },
    hit() { tone(140, 0.25, 'sawtooth', 0.16, 60); },
    denied() { tone(220, 0.12, 'square', 0.07, 180); },
    click() { tone(660, 0.06, 'sine', 0.08); },
    engine(on) {
      if (muted) on = false;
      const ac = ensure();
      if (!ac) return;
      if (on && !hum) {
        hum = ac.createOscillator();
        const amp = ac.createGain();
        hum.type = 'sawtooth';
        hum.frequency.value = 52;
        amp.gain.value = 0.025;
        hum.connect(amp);
        amp.connect(ac.destination);
        hum.start();
      } else if (!on && hum) {
        try { hum.stop(); } catch { /* already stopped */ }
        hum = null;
      }
    },
  };
}
