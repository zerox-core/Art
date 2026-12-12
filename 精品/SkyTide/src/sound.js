const notes = {
  click: [660],
  ring: [784, 1175],
  discover: [392, 494, 587, 880],
  treasure: [659, 784, 988, 1319, 1568],
  finish: [523, 659, 784, 1047, 988, 1175, 1568],
  takeoff: [330, 494, 659],
};

function gain(ctx, destination, value = 0) {
  const node = ctx.createGain();
  node.gain.value = value;
  node.connect(destination);
  return node;
}

export class FlightAudio {
  constructor() {
    this.enabled = true;
    this.paused = false;
  }

  unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio || !this.enabled) return;
    if (!this.ctx) {
      let ctx;
      try { ctx = new Audio(); } catch { return; }
      this.ctx = ctx;
      this.master = gain(ctx, ctx.destination, this.paused ? 0 : 0.65);
      this.engine = gain(ctx, this.master);
      this.prop = ctx.createOscillator();
      this.prop.setPeriodicWave(ctx.createPeriodicWave(
        new Float32Array(9), new Float32Array([0, 1, .58, .27, .31, .08, .12, .04, .04])
      ));
      this.prop.connect(this.engine);
      this.prop.start();

      // Small pitch variations keep a steady cruising RPM from sounding static.
      const drift = ctx.createOscillator();
      drift.frequency.value = 1.3;
      drift.connect(gain(ctx, this.prop.detune, 6));
      drift.start();

      this.noise = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
      for (let i = 0; i < 2; i++) {
        const samples = this.noise.getChannelData(i);
        for (let j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1;
      }
      this.wind = this.rush(460);
      this.spray = this.rush(2200);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  rush(hz, duration = 0) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = !duration;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = hz;
    const level = gain(ctx, this.master);
    src.connect(filter).connect(level);
    src.start(ctx.currentTime, Math.random());
    if (duration) src.stop(ctx.currentTime + duration);
    return { volume: level.gain, cutoff: filter.frequency };
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.ctx) {
      this.master.gain.setTargetAtTime(enabled && !this.paused ? 0.65 : 0, this.ctx.currentTime, .02);
    }
  }

  update(speed, altitude, boosting, paused, dt) {
    if (paused !== this.paused) {
      this.paused = paused;
      this.setEnabled(this.enabled);
    }
    if (!this.ctx || paused || !this.enabled || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const v = Math.min(1, Math.max(0, speed / 80));
    const skim = Math.max(0, 1 - Math.max(0, altitude - 1.6) / 9);
    this.prop.frequency.setTargetAtTime(32 + 37 * v + (boosting ? 11 : 0), t, .22);
    this.engine.gain.setTargetAtTime(.042 + .058 * v, t, .14);
    this.wind.cutoff.setTargetAtTime(280 + 900 * v, t, .2);
    this.wind.volume.setTargetAtTime(.035 + .26 * v * v, t, .25);
    this.spray.volume.setTargetAtTime((.05 + .25 * v) * skim * skim, t, .09);
  }

  cue(type) {
    if (!this.ctx || !this.enabled || this.paused) return;
    const ctx = this.ctx;
    const time = ctx.currentTime;
    if (type === 'splash' || type === 'crash') {
      const crash = type === 'crash';
      const { volume, cutoff } = this.rush(crash ? 900 : 3900, .85);
      cutoff.exponentialRampToValueAtTime(crash ? 65 : 420, time + .7);
      volume.linearRampToValueAtTime(crash ? .95 : .42, time + .024);
      volume.exponentialRampToValueAtTime(.0001, time + .8);
      return;
    }
    const click = type === 'click';
    const length = click ? .075 : type === 'ring' ? .38 : .65;
    notes[type]?.forEach((frequency, i) => {
      const start = time + i * (type === 'finish' ? .135 : .082);
      const tone = ctx.createOscillator();
      tone.frequency.value = frequency;
      tone.type = click ? 'sine' : 'triangle';
      const level = gain(ctx, this.master);
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(click ? .075 : .135, start + .009);
      level.gain.exponentialRampToValueAtTime(.0001, start + length);
      tone.connect(level);
      tone.start(start);
      tone.stop(start + length);
    });
  }
}
