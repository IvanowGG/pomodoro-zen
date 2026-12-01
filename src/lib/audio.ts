/**
 * Ambient sound and chimes synthesised with the Web Audio API.
 * No audio files are shipped: every sound is generated from noise and oscillators.
 */
export type Ambient = 'off' | 'rain' | 'waves' | 'brown';

export const AMBIENTS: { id: Ambient; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'rain', label: 'Rain' },
  { id: 'waves', label: 'Waves' },
  { id: 'brown', label: 'Deep' },
];

/** Fill `out` with brown (red) noise: integrated white noise, normalised. */
export function brownNoise(out: Float32Array, rand: () => number = Math.random): Float32Array {
  let last = 0;
  for (let i = 0; i < out.length; i++) {
    const white = rand() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    out[i] = last * 3.5;
  }
  return out;
}

/** Fill `out` with pink noise (Paul Kellet's economy filter). */
export function pinkNoise(out: Float32Array, rand: () => number = Math.random): Float32Array {
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < out.length; i++) {
    const white = rand() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    out[i] = (b0 + b1 + b2 + white * 0.1848) * 0.11;
  }
  return out;
}

type Ctx = AudioContext;

export class SoundEngine {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private current: Ambient = 'off';
  private volume = 0.5;

  private ensure(): Ctx | null {
    if (this.ctx) return this.ctx;
    const AC = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  private loop(ctx: Ctx, fill: (a: Float32Array) => Float32Array): AudioBufferSourceNode {
    const seconds = 6;
    const buf = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) fill(buf.getChannelData(ch));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    return src;
  }

  setVolume(v: number) {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
  }

  get playing(): Ambient {
    return this.current;
  }

  stopAmbient() {
    for (const n of this.nodes) {
      try {
        if (n instanceof AudioScheduledSourceNode) n.stop();
        n.disconnect();
      } catch {
        /* already stopped */
      }
    }
    this.nodes = [];
    this.current = 'off';
  }

  play(kind: Ambient) {
    this.stopAmbient();
    if (kind === 'off') return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    void ctx.resume();
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(1, ctx.currentTime, 0.6); // gentle fade in
    out.connect(this.master);
    const nodes: AudioNode[] = [out];

    if (kind === 'brown') {
      const src = this.loop(ctx, brownNoise);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 500;
      src.connect(lp).connect(out);
      src.start();
      nodes.push(src, lp);
    } else if (kind === 'rain') {
      const src = this.loop(ctx, pinkNoise);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 400;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 6000;
      const g = ctx.createGain();
      g.gain.value = 0.9;
      src.connect(hp).connect(lp).connect(g).connect(out);
      src.start();
      nodes.push(src, hp, lp, g);
    } else {
      // waves: brown noise swelling with a slow LFO on gain and filter cutoff
      const src = this.loop(ctx, brownNoise);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;
      const swell = ctx.createGain();
      swell.gain.value = 0.55;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.09;
      const depth = ctx.createGain();
      depth.gain.value = 0.4;
      const lfoF = ctx.createGain();
      lfoF.gain.value = 400;
      lfo.connect(depth).connect(swell.gain);
      lfo.connect(lfoF).connect(lp.frequency);
      src.connect(lp).connect(swell).connect(out);
      src.start();
      lfo.start();
      nodes.push(src, lp, swell, lfo, depth, lfoF);
    }
    this.nodes = nodes;
    this.current = kind;
  }

  /** A soft three-note bell, rising for "back to focus", falling for "take a break". */
  chime(rising = true) {
    const ctx = this.ensure();
    if (!ctx) return;
    void ctx.resume();
    const notes = rising ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25];
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * 0.18;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.7);
    });
  }
}
