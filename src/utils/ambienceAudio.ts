// Procedural Web Audio ambience synthesizer for Rain on the window,
// Crackling fireplace, and gentle timer completion chimes.
// Produces smooth natural sound without relying on external audio CDNs.

class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private fireGain: GainNode | null = null;
  private fireSource: AudioBufferSourceNode | null = null;
  private crackleTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown', seconds = 4): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 0.25;
      }
    }
    return buffer;
  }

  public setRain(enabled: boolean, volumePercent: number): void {
    const level = Math.max(0, Math.min(1, volumePercent / 100));
    if (!enabled) {
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.rainSource || !this.rainGain) {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      source.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'lowpass';
      bandpass.frequency.value = 1800;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 220;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(bandpass);
      bandpass.connect(highpass);
      highpass.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.rainSource = source;
      this.rainGain = gain;
    }

    this.rainGain.gain.setTargetAtTime(level * 0.45, ctx.currentTime, 0.2);
  }

  private scheduleCrackle(volumePercent: number): void {
    if (this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (!this.fireGain || !this.ctx || this.fireGain.gain.value < 0.005) {
      return;
    }

    const delay = 140 + Math.random() * 680;
    this.crackleTimer = window.setTimeout(() => {
      if (!this.ctx || !this.fireGain || this.fireGain.gain.value < 0.005) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const burstGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400 + Math.random() * 2200, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.018);

      const level = Math.max(0, Math.min(1, volumePercent / 100));
      burstGain.gain.setValueAtTime(level * (0.04 + Math.random() * 0.05), now);
      burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

      osc.connect(burstGain);
      burstGain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.025);

      this.scheduleCrackle(volumePercent);
    }, delay);
  }

  public setFireplace(enabled: boolean, volumePercent: number): void {
    const level = Math.max(0, Math.min(1, volumePercent / 100));
    if (!enabled) {
      if (this.fireGain && this.ctx) {
        this.fireGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
      }
      if (this.crackleTimer !== null) {
        window.clearTimeout(this.crackleTimer);
        this.crackleTimer = null;
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.fireSource || !this.fireGain) {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'brown', 5);
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 340;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.fireSource = source;
      this.fireGain = gain;
    }

    this.fireGain.gain.setTargetAtTime(level * 0.65, ctx.currentTime, 0.2);
    this.scheduleCrackle(volumePercent);
  }

  public playChime(muted: boolean): void {
    if (muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 1.5);
    });
  }
}

export const ambienceEngine = new AmbienceEngine();
