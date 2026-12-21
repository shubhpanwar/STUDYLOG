// Procedural Web Audio ambience synthesizer for Rain, Fireplace,
// Warm Lo-Fi Pad, Wind & Soft Chimes, Alpha Focus Hum (10 Hz),
// Soft Brown Noise, and gentle timer completion chimes.
// Produces smooth, cozy study audio without external downloads.

class AmbienceEngine {
  private ctx: AudioContext | null = null;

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
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown', seconds = 5): AudioBuffer {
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

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 1800;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 220;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(lowpass);
      lowpass.connect(highpass);
      highpass.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.rainSource = source;
      this.rainGain = gain;
    }

    this.rainGain.gain.setTargetAtTime(level * 0.45, ctx.currentTime, 0.2);
  }

  private scheduleCrackle(): void {
    if (this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (!this.fireEnabled || !this.ctx) return;

    const delay = 160 + Math.random() * 680;
    this.crackleTimer = window.setTimeout(() => {
      if (!this.fireEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const burstGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400 + Math.random() * 2200, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.018);

      const level = Math.max(0, Math.min(1, this.fireVol / 100));
      burstGain.gain.setValueAtTime(level * (0.04 + Math.random() * 0.045), now);
      burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

      osc.connect(burstGain);
      burstGain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.025);

      this.scheduleCrackle();
    }, delay);
  }

  public setFireplace(enabled: boolean, volumePercent: number): void {
    this.fireEnabled = enabled;
    this.fireVol = volumePercent;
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
    if (this.crackleTimer === null) {
      this.scheduleCrackle();
    }
  }

  private playNextPadChord(): void {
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
    filter.frequency.setValueAtTime(520, now);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(0.22, now + 2.2);
    chordGain.gain.setValueAtTime(0.2, now + 5.0);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + 8.0);

    filter.connect(chordGain);
    chordGain.connect(this.padGain);

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i % 2 === 0 ? -1 : 1) * 3.5, now);

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = i === 0 ? 0.35 : 0.16;

      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      osc.stop(now + 8.3);
    });

    this.padTimer = window.setTimeout(() => {
      this.playNextPadChord();
    }, 6400);
  }

  public setPianoPad(enabled: boolean, volumePercent: number): void {
    this.padEnabled = enabled;
    const level = Math.max(0, Math.min(1, volumePercent / 100));

    if (!enabled) {
      if (this.padGain && this.ctx) {
        this.padGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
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
      gain.connect(ctx.destination);
      this.padGain = gain;
    }

    this.padGain.gain.setTargetAtTime(level * 0.55, ctx.currentTime, 0.35);
    if (this.padTimer === null) {
      this.playNextPadChord();
    }
  }

  private scheduleBreezeChime(): void {
    if (this.breezeTimer !== null) {
      window.clearTimeout(this.breezeTimer);
      this.breezeTimer = null;
    }
    if (!this.breezeEnabled || !this.ctx) return;

    const delay = 2200 + Math.random() * 3800;
    this.breezeTimer = window.setTimeout(() => {
      if (!this.breezeEnabled || !this.ctx) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // Gentle pentatonic wind chime note
      const scale = [587.33, 659.25, 783.99, 880.0, 987.77];
      const freq = scale[Math.floor(Math.random() * scale.length)];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const level = Math.max(0, Math.min(1, this.breezeVol / 100));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(level * 0.032, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 3.5);

      if (this.breezeFilter) {
        const nextFreq = 300 + Math.random() * 240;
        this.breezeFilter.frequency.setTargetAtTime(nextFreq, now, 1.8);
      }

      this.scheduleBreezeChime();
    }, delay);
  }

  public setBreeze(enabled: boolean, volumePercent: number): void {
    this.breezeEnabled = enabled;
    this.breezeVol = volumePercent;
    const level = Math.max(0, Math.min(1, volumePercent / 100));

    if (!enabled) {
      if (this.breezeGain && this.ctx) {
        this.breezeGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.28);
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
      filter.frequency.value = 380;
      filter.Q.value = 0.85;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.breezeSource = source;
      this.breezeFilter = filter;
      this.breezeGain = gain;
    }

    this.breezeGain.gain.setTargetAtTime(level * 0.55, ctx.currentTime, 0.35);
    if (this.breezeTimer === null) {
      this.scheduleBreezeChime();
    }
  }

  public setFocusHum(enabled: boolean, volumePercent: number): void {
    const level = Math.max(0, Math.min(1, volumePercent / 100));
    if (!enabled) {
      if (this.humGain && this.ctx) {
        this.humGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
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
      lowpass.frequency.value = 360;
      lowpass.connect(master);
      master.connect(ctx.destination);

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
      createVoice(216, -0.55, 0.25);
      createVoice(226, 0.55, 0.25);
      createVoice(108, 0, 0.2);

      this.humGain = master;
      this.humStarted = true;
    }

    this.humGain.gain.setTargetAtTime(level * 0.2, ctx.currentTime, 0.35);
  }

  public setBrownNoise(enabled: boolean, volumePercent: number): void {
    const level = Math.max(0, Math.min(1, volumePercent / 100));
    if (!enabled) {
      if (this.brownGain && this.ctx) {
        this.brownGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.22);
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
      lowpass.frequency.value = 420;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.brownSource = source;
      this.brownGain = gain;
    }

    this.brownGain.gain.setTargetAtTime(level * 0.85, ctx.currentTime, 0.25);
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
