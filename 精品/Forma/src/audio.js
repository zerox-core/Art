const chords = [
  [147, 220, 330, 370],
  [110, 165, 247, 294],
  [131, 196, 294, 330],
  [98, 147, 220, 247],
  [123.5, 185, 294, 330],
];

export function createSound() {
  let ctx, master, mix, timer;
  let enabled = false, chord = chords[0], lastTouch = -1;

  function tone(hz, level, attack, decay, delay = 0) {
    const start = ctx.currentTime + delay;
    const wave = ctx.createOscillator();
    const amp = ctx.createGain();
    wave.frequency.value = hz;
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(level, start + attack);
    amp.gain.exponentialRampToValueAtTime(.00001, start + attack + decay);
    wave.connect(amp).connect(mix);
    wave.start(start);
    wave.stop(start + attack + decay);
  }

  function glass(hz, level) {
    tone(hz, level, .045, 4);
    tone(hz * 2.01, level * .22, .02, 2);
    tone(hz * 3.82, level * .08, .012, .9);
  }

  function drift() {
    tone(chord[0], .045, 2.4, 11);
    tone(chord[1], .025, 2.8, 10, .4);
    tone(chord[Math.random() < .5 ? 2 : 3], .014, 1.8, 9, 1.5);
    timer = setTimeout(drift, 5100 + Math.random() * 1800);
  }

  function select(index, announce = true) {
    chord = chords[index] || chords[0];
    if (!enabled || document.hidden) return;
    clearTimeout(timer);
    mix?.gain.setTargetAtTime(0, ctx.currentTime, .15);
    mix = ctx.createGain();
    mix.connect(master);
    if (announce) glass(chord[2] * 2, .03);
    drift();
  }

  function touch(amount) {
    if (!enabled || document.hidden || ctx.currentTime - lastTouch < .34) return;
    lastTouch = ctx.currentTime;
    glass(chord[Math.round(amount * 2) + 1] * 2, .009 + amount * .014);
  }

  function toggle(index) {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      try { ctx = new Audio(); } catch { return false; }
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      document.addEventListener('visibilitychange', () => {
        clearTimeout(timer);
        if (!enabled || document.hidden) ctx.suspend();
        else {
          ctx.resume();
          select(chords.indexOf(chord), false);
        }
      });
    }
    enabled = !enabled;
    clearTimeout(timer);
    master.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, .035);
    if (enabled) {
      ctx.resume();
      select(index);
    } else {
      timer = setTimeout(() => ctx.suspend(), 350);
    }
    return enabled;
  }

  return { toggle, select, touch };
}
