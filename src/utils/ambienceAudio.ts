// Procedural Web Audio ambience synthesizer for Rain, Fireplace,
// and gentle timer completion chimes.
// Produces balanced, clearly audible study audio with zero external downloads.

export function normalizeNoiseSamples(samples: Float32Array, targetRms = 0.22): Float32Array {
  if (samples.length === 0) return samples;
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) {
    sum += samples[i];
  }
  const mean = sum / samples.length;

  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const centered = samples[i] - mean;
    samples[i] = centered;
    sumSq += centered * centered;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  if (rms <= 1e-6) return samples;

  const scale = targetRms / rms;
  for (let i = 0; i < samples.length; i += 1) {
    const v = samples[i] * scale;
    samples[i] = v > 0.95 ? 0.95 : v < -0.95 ? -0.95 : v;
  }
  return samples;
}

export function perceptualVolume(volumePercent: number): number {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(volumePercent) ? volumePercent : 0));
  if (clamped === 0) return 0;
  return Math.pow(clamped / 100, 1.35);
}

class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Rain
  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;

  // Fireplace
  private fireGain: GainNode | null = null;
  private fireSource: AudioBufferSourceNode | null = null;
  private fireEnabled = false;
  private fireVol = 40;
  private crackleTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Browser may still require another gesture inside strict iframes.
      });
    }
    if (!this.masterGain) {
      const master = this.ctx.createGain();
      master.gain.value = 0.95;

      // Gentle soft-limiter so mixing both sounds never clips harshly
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.18;

      master.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.masterGain = master;
    }
    return this.ctx;
  }

  private getOutputBus(ctx: AudioContext): AudioNode {
    return this.masterGain ?? ctx.destination;
  }

  /**
   * Call synchronously inside click/pointer handlers to unlock Web Audio
   * under strict browser and iframe autoplay policies.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignored; retried on next user gesture
      });
    }
    try {
      const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore if context cannot schedule yet
    }
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown', seconds = 5): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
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
        data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
      }
      normalizeNoiseSamples(data, 0.24);
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut;
      }
      normalizeNoiseSamples(data, 0.24);
    }

    // Gentle crossfade at loop seam so looping never clicks
    const fadeSamples = Math.min(2048, Math.floor(length * 0.05));
    for (let i = 0; i < fadeSamples; i += 1) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      data[tailIdx] = data[tailIdx] * (1 - t) + data[i] * t;
    }
    return buffer;
  }

  private setSmoothGain(ctx: AudioContext, param: AudioParam, value: number, timeConst = 0.12): void {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, timeConst);
  }

  public setRain(enabled: boolean, volumePercent: number): void {
    const level = perceptualVolume(volumePercent);
    if (!enabled) {
      if (this.rainGain && this.ctx) {
        this.setSmoothGain(this.ctx, this.rainGain.gain, 0, 0.15);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.rainSource || !this.rainGain) {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2400;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 180;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(lowpass);
      lowpass.connect(highpass);
      highpass.connect(gain);
      gain.connect(this.getOutputBus(ctx));
      source.start();

      this.rainSource = source;
      this.rainGain = gain;
    }

    this.setSmoothGain(ctx, this.rainGain.gain, level * 0.58, 0.14);
  }

  private emitCrackleBurst(): void {
    if (!this.fireEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const level = perceptualVolume(this.fireVol);
    if (level <= 0) return;

    const osc = ctx.createOscillator();
    const burstGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100 + Math.random() * 2100, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.022);

    burstGain.gain.setValueAtTime(level * (0.14 + Math.random() * 0.16), now);
    burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(burstGain);
    burstGain.connect(this.getOutputBus(ctx));
    osc.start(now);
    osc.stop(now + 0.032);
  }

  private scheduleCrackle(immediate = false): void {
    if (this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (!this.fireEnabled || !this.ctx) return;

    const delay = immediate ? 120 : 180 + Math.random() * 620;
    this.crackleTimer = window.setTimeout(() => {
      if (!this.fireEnabled || !this.ctx) return;
      this.emitCrackleBurst();
      this.scheduleCrackle(false);
    }, delay);
  }

  public setFireplace(enabled: boolean, volumePercent: number): void {
    this.fireEnabled = enabled;
    this.fireVol = volumePercent;
    const level = perceptualVolume(volumePercent);
    if (!enabled) {
      if (this.fireGain && this.ctx) {
        this.setSmoothGain(this.ctx, this.fireGain.gain, 0, 0.15);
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
      lowpass.frequency.value = 480;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(this.getOutputBus(ctx));
      source.start();

      this.fireSource = source;
      this.fireGain = gain;
    }

    this.setSmoothGain(ctx, this.fireGain.gain, level * 0.72, 0.14);
    if (this.crackleTimer === null) {
      this.scheduleCrackle(true);
    }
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
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 1.4);
      osc.connect(gain);
      gain.connect(this.getOutputBus(ctx));
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 1.5);
    });
  }
}

export const ambienceEngine = new AmbienceEngine();
