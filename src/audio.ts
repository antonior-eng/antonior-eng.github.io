export class Sfx {
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  constructor(muted = false) {
    this.muted = muted;
  }

  unlock(): void {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.8;
        this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 0.5);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noise = buf;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.applyMute();
    } catch {
      /* audio is optional */
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMute();
  }

  private applyMute(): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const target = this.muted ? 0 : 0.8;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(target, t + 0.03);
  }

  puff(): void {
    this.noiseBurst(0.1, 980, 180, 0.16, 0);
    this.tone(340, 150, 0.13, 'sine', 0.11, 0);
  }

  point(): void {
    this.tone(698, 698, 0.09, 'sine', 0.07, 0);
    this.tone(880, 880, 0.13, 'sine', 0.055, 0.07);
  }

  bonus(): void {
    this.tone(523, 523, 0.12, 'triangle', 0.06, 0);
    this.tone(659, 659, 0.14, 'triangle', 0.06, 0.09);
    this.tone(784, 784, 0.22, 'triangle', 0.055, 0.18);
  }

  snore(): void {
    this.snoreBreath(0);
    this.snoreBreath(0.78);
  }

  private snoreBreath(when: number): void {
    this.noiseBurst(0.42, 520, 140, 0.07, when);
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(78, t);
    o.frequency.linearRampToValueAtTime(150, t + 0.32);
    o.frequency.linearRampToValueAtTime(60, t + 0.7);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.74);
    const whistle = this.ctx.createOscillator();
    const wg = this.ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(320, t + 0.18);
    whistle.frequency.linearRampToValueAtTime(420, t + 0.4);
    whistle.frequency.linearRampToValueAtTime(240, t + 0.65);
    wg.gain.setValueAtTime(0.0001, t + 0.18);
    wg.gain.exponentialRampToValueAtTime(0.04, t + 0.32);
    wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
    whistle.connect(wg);
    wg.connect(this.master);
    whistle.start(t + 0.18);
    whistle.stop(t + 0.7);
  }

  private tone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    when: number,
  ): void {
    if (!this.ctx || !this.master || gain <= 0) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noiseBurst(dur: number, f0: number, f1: number, gain: number, when: number): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur);
  }
}
