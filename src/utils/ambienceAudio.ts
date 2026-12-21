// Procedural Web Audio ambience synthesizer for Rain, Fireplace,
// Warm Lo-Fi Pad, Wind & Soft Chimes, Alpha Focus Hum (10 Hz),
// Soft Brown Noise, and gentle timer completion chimes.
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

  // Warm Lo-Fi Pad
  private padGain: GainNode | null = null;
  private padEnabled = false;
  private padTimer: number | null = null;
  private padChordIdx = 0;

  // Wind & Soft Chimes
  private breezeGain: GainNode | null = null;
  private breezeSource: AudioBufferSourceNode | null = null;
  private breezeFilter: BiquadFilterNode | null = null;
  private breezeEnabled = false;
  private breezeVol = 35;
  private breezeTimer: number | null = null;

  // Alpha Focus Hum (10 Hz gentle binaural)
  private humGain: GainNode | null = null;
  private humStarted = false;

  // Soft Brown Noise
  private brownGain: GainNode | null = null;
  private brownSource: AudioBufferSourceNode | null = null;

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

      // Gentle soft-limiter so mixing multiple channels never clips harshly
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
    // Tiny silent tick guarantees iOS Safari/Chrome unlocks audio hardware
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

  private playNextPadChord(fastAttack = false): void {
    if (!this.padEnabled || !this.ctx || !this.padGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Soft warm jazz-study voicings: Cmaj9 -> Am9 -> Fmaj7 -> G6add9
    const chords = [
      [130.81, 196.0, 246.94, 293.66, 329.63],
      [110.0, 164.81, 196.0, 246.94, 261.63],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63, 440.0],
    ];
    const chord = chords[this.padChordIdx % chords.length];
    this.padChordIdx += 1;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(860, now);

    const attackTime = fastAttack ? 0.25 : 1.4;
    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(0.36, now + attackTime);
    chordGain.gain.setValueAtTime(0.32, now + 4.8);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + 7.6);

    filter.connect(chordGain);
    chordGain.connect(this.padGain);

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i % 2 === 0 ? -1 : 1) * 3.5, now);

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = i === 0 ? 0.34 : 0.21;

      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      osc.stop(now + 7.9);
    });

    this.padTimer = window.setTimeout(() => {
      this.playNextPadChord(false);
    }, 6100);
  }

  public setPianoPad(enabled: boolean, volumePercent: number): void {
    const wasEnabled = this.padEnabled;
    this.padEnabled = enabled;
    const level = perceptualVolume(volumePercent);

    if (!enabled) {
      if (this.padGain && this.ctx) {
        this.setSmoothGain(this.ctx, this.padGain.gain, 0, 0.2);
      }
      if (this.padTimer !== null) {
        window.clearTimeout(this.padTimer);
        this.padTimer = null;
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.padGain) {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(this.getOutputBus(ctx));
      this.padGain = gain;
    }

    this.setSmoothGain(ctx, this.padGain.gain, level * 0.95, 0.16);
    if (!wasEnabled || this.padTimer === null) {
      if (this.padTimer !== null) {
        window.clearTimeout(this.padTimer);
        this.padTimer = null;
      }
      this.playNextPadChord(true);
    }
  }

  private emitWindChime(): void {
    if (!this.breezeEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const level = perceptualVolume(this.breezeVol);
    if (level <= 0) return;

    // Gentle pentatonic wind chime note
    const scale = [587.33, 659.25, 783.99, 880.0, 987.77];
    const freq = scale[Math.floor(Math.random() * scale.length)];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(level * 0.15, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(gain);
    gain.connect(this.getOutputBus(ctx));
    osc.start(now);
    osc.stop(now + 3.3);

    if (this.breezeFilter) {
      const nextFreq = 340 + Math.random() * 260;
      this.breezeFilter.frequency.setTargetAtTime(nextFreq, now, 1.5);
    }
  }

  private scheduleBreezeChime(immediate = false): void {
    if (this.breezeTimer !== null) {
      window.clearTimeout(this.breezeTimer);
      this.breezeTimer = null;
    }
    if (!this.breezeEnabled || !this.ctx) return;

    const delay = immediate ? 260 : 2100 + Math.random() * 3200;
    this.breezeTimer = window.setTimeout(() => {
      if (!this.breezeEnabled || !this.ctx) return;
      this.emitWindChime();
      this.scheduleBreezeChime(false);
    }, delay);
  }

  public setBreeze(enabled: boolean, volumePercent: number): void {
    this.breezeEnabled = enabled;
    this.breezeVol = volumePercent;
    const level = perceptualVolume(volumePercent);

    if (!enabled) {
      if (this.breezeGain && this.ctx) {
        this.setSmoothGain(this.ctx, this.breezeGain.gain, 0, 0.2);
      }
      if (this.breezeTimer !== null) {
        window.clearTimeout(this.breezeTimer);
        this.breezeTimer = null;
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.breezeSource || !this.breezeGain) {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'brown', 6);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputBus(ctx));
      source.start();

      this.breezeSource = source;
      this.breezeFilter = filter;
      this.breezeGain = gain;
    }

    this.setSmoothGain(ctx, this.breezeGain.gain, level * 0.78, 0.16);
    if (this.breezeTimer === null) {
      this.scheduleBreezeChime(true);
    }
  }

  public setFocusHum(enabled: boolean, volumePercent: number): void {
    const level = perceptualVolume(volumePercent);
    if (!enabled) {
      if (this.humGain && this.ctx) {
        this.setSmoothGain(this.ctx, this.humGain.gain, 0, 0.2);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.humStarted || !this.humGain) {
      const master = ctx.createGain();
      master.gain.value = 0;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 540;
      lowpass.connect(master);
      master.connect(this.getOutputBus(ctx));

      const createVoice = (freq: number, pan: number, vol: number) => {
        const osc = ctx.createOscillator();
        const voiceGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        voiceGain.gain.value = vol;

        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.value = pan;
          osc.connect(voiceGain);
          voiceGain.connect(panner);
          panner.connect(lowpass);
        } else {
          osc.connect(voiceGain);
          voiceGain.connect(lowpass);
        }
        osc.start();
      };

      // Mellow 10 Hz alpha-wave study hum anchored on warm A=432/216 Hz
      // Plus subtle 324 Hz fifth harmonic so laptop speakers carry the tone clearly.
      createVoice(216, -0.55, 0.32);
      createVoice(226, 0.55, 0.32);
      createVoice(108, 0, 0.22);
      createVoice(324, 0, 0.12);

      this.humGain = master;
      this.humStarted = true;
    }

    this.setSmoothGain(ctx, this.humGain.gain, level * 0.45, 0.18);
  }

  public setBrownNoise(enabled: boolean, volumePercent: number): void {
    const level = perceptualVolume(volumePercent);
    if (!enabled) {
      if (this.brownGain && this.ctx) {
        this.setSmoothGain(this.ctx, this.brownGain.gain, 0, 0.16);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.brownSource || !this.brownGain) {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'brown', 6);
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 620;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(this.getOutputBus(ctx));
      source.start();

      this.brownSource = source;
      this.brownGain = gain;
    }

    this.setSmoothGain(ctx, this.brownGain.gain, level * 0.85, 0.15);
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
