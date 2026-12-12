const scenes = [
  // Distant rain, canopy, cutoff, seconds between nearby drips.
  [.33, .46, 2050, 2.7],
  [.45, .27, 1390, 4.6],
  [.31, .36, 1640, 3.6],
];
const random = (lo, hi) => lo + Math.random() * (hi - lo);
const clamp = x => Math.min(1, Math.max(0, x));

export function createRain() {
  let ctx, master, air, leaves, noise, timer;
  let enabled = false, level = .48, scene = scenes[0];
  let lastBrush = -1, lastDrop = -1, lastMist = -1, lastPress = -1;

  // Each channel has its own irregular sequence of soft leaf impacts.
  function texture(seconds, patter) {
    const rate = 24000;
    const buffer = ctx.createBuffer(2, Math.round(seconds * rate), rate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      if (!patter) {
        for (let i = 0; i < data.length; i++) data[i] = random(-1, 1);
        continue;
      }
      let amp = .14, decay = .99, next = 0;
      for (let i = 0; i < data.length; i++) {
        if (i === next) {
          next += Math.ceil(random(1, rate / 72));
          decay = random(.985, .997);
          amp = Math.min(.85, amp * .5 + random(.05, .52));
        }
        data[i] = random(-amp, amp);
        amp *= decay;
      }
    }
    return buffer;
  }

  function layer(buffer, low, rate) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = rate;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = low;
    hp.Q.value = -.5;
    const lp = ctx.createBiquadFilter();
    lp.Q.value = -3;
    const gain = ctx.createGain();
    const swell = ctx.createGain();
    const drift = ctx.createOscillator();
    const depth = ctx.createGain();
    depth.gain.value = .13;
    drift.frequency.value = random(.027, .086);
    drift.connect(depth).connect(swell.gain);
    src.connect(hp).connect(lp).connect(gain).connect(swell).connect(master);
    src.start();
    drift.start();
    return { gain: gain.gain, cutoff: lp.frequency };
  }

  function mode(index) {
    scene = scenes[index] || scenes[0];
    if (!ctx) return;
    const now = ctx.currentTime;
    air.gain.setTargetAtTime(scene[0], now, .95);
    leaves.gain.setTargetAtTime(scene[1], now, .95);
    air.cutoff.setTargetAtTime(scene[2] * .55, now, 1.1);
    leaves.cutoff.setTargetAtTime(scene[2] * 1.85, now, 1.1);
  }

  function voice(source, pan, peak, attack, duration) {
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.min(1, Math.max(-1, pan));
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(.00001, t + duration);
    source.connect(gain).connect(stereo).connect(master);
  }

  function rustle(pan, hz, peak, attack, duration) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = .75;
    src.connect(filter);
    voice(filter, pan, peak, attack, duration);
    src.start(ctx.currentTime, random(0, noise.duration - duration), duration);
  }

  function drop(pan = 0, strength = .5) {
    if (!enabled || ctx.currentTime - lastDrop < .065) return;
    lastDrop = ctx.currentTime;
    const size = clamp(strength);
    const pitch = random(880, 1380) * (1 - .47 * size);
    rustle(pan, pitch * 2.1, .11 + .19 * size, .002, .115);
    const bubble = ctx.createOscillator();
    bubble.frequency.setValueAtTime(pitch, lastDrop);
    bubble.frequency.exponentialRampToValueAtTime(pitch * 1.34, lastDrop + .06);
    voice(bubble, pan, .014 + .047 * size, .004, .12 + .09 * size);
    bubble.start();
    bubble.stop(lastDrop + .23);
  }

  function scatter() {
    timer = setTimeout(() => {
      if (ctx.state === 'running') drop(random(-.88, .88), random(.15, .58));
      scatter();
    }, random(320, 1680) * scene[3]);
  }

  function volume(amount) {
    level = clamp(amount);
    if (enabled) master.gain.setTargetAtTime(level, ctx.currentTime, .055);
  }

  function toggle() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      try { ctx = new Audio({ latencyHint: 'playback' }); } catch { return false; }
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      noise = texture(9.37, false);
      air = layer(noise, 155, .8);
      leaves = layer(texture(16.83, true), 750, .95);
      mode(scenes.indexOf(scene));
    }
    enabled = !enabled;
    clearTimeout(timer);
    if (enabled) {
      ctx.resume();
      master.gain.setTargetAtTime(level, ctx.currentTime, .48);
      scatter();
    } else {
      master.gain.setTargetAtTime(0, ctx.currentTime, .06);
      timer = setTimeout(() => ctx.suspend(), 450);
    }
    return enabled;
  }

  return {
    toggle, volume, mode, drop,
    gust(dir) {
      if (!enabled) return;
      rustle(-.68*dir, 620, .21, .22, 1.62);
      rustle(.52*dir, 1570, .14, .51, 1.85);
    },
    mist() {
      if (!enabled || ctx.currentTime - lastMist < .37) return;
      lastMist = ctx.currentTime;
      rustle(.08, 3470, .17, .085, .91);
      rustle(-.18, 1920, .19, .15, 1.22);
    },
    brush(pan = 0) {
      if (!enabled || ctx.currentTime - lastBrush < .17) return;
      lastBrush = ctx.currentTime;
      rustle(pan, random(1050, 2380), .12, .058, .48);
    },
    press() {
      if (!enabled || ctx.currentTime - lastPress < .17) return;
      lastPress = ctx.currentTime;
      rustle(0, 420, .39, .035, .42);
    },
  };
}
