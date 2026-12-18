export type SoundKind =
  | 'deal'
  | 'chip'
  | 'check'
  | 'fold'
  | 'turn'
  | 'win'
  | 'allin'
  | 'eliminate'
  | 'click'
  | 'claim'
  | 'fanfare';

class CasinoSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  public muted = false;
  public volume = 0.8; // 0..1
  public soundPack: 'casino' | 'cyber' | 'soft' = 'casino';
  public uiClickSounds = true;

  public configure(opts: {
    muted?: boolean;
    volume?: number;
    soundPack?: 'casino' | 'cyber' | 'soft';
    uiClickSounds?: boolean;
  }): void {
    if (opts.muted !== undefined) this.muted = opts.muted;
    if (opts.volume !== undefined) {
      this.volume = Math.max(0, Math.min(1, opts.volume));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
    }
    if (opts.soundPack !== undefined) this.soundPack = opts.soundPack;
    if (opts.uiClickSounds !== undefined) this.uiClickSounds = opts.uiClickSounds;
  }

  private get outputNode(): AudioNode | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(ctx.destination);
    }
    return this.masterGain;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.005) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  public play(kind: SoundKind): void {
    if (kind === 'click' && !this.uiClickSounds) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchMult =
      this.soundPack === 'cyber' ? 1.22 : this.soundPack === 'soft' ? 0.84 : 1.0;
    try {
      switch (kind) {
        case 'deal':
          this.playCardFlick(ctx, now);
          break;
        case 'chip':
          this.playChipClink(ctx, now, 1, pitchMult);
          break;
        case 'allin':
          this.playChipClink(ctx, now, 3, pitchMult);
          this.playSubThump(ctx, now);
          break;
        case 'check':
          this.playWoodTap(ctx, now);
          this.playWoodTap(ctx, now + 0.11);
          break;
        case 'fold':
          this.playFoldSwoosh(ctx, now);
          break;
        case 'turn':
          this.playTurnChime(ctx, now);
          break;
        case 'win':
          this.playWinFanfare(ctx, now);
          break;
        case 'eliminate':
          this.playEliminationToll(ctx, now);
          break;
        case 'click':
          this.playUiTick(ctx, now, pitchMult);
          break;
        case 'claim':
          this.playRewardClaim(ctx, now);
          break;
        case 'fanfare':
          this.playWinFanfare(ctx, now);
          this.playRewardClaim(ctx, now + 0.14);
          break;
      }
    } catch {
      // Ignore audio errors if autoplay policy blocks
    }
  }

  private playCardFlick(ctx: AudioContext, now: number): void {
    const bufferSize = Math.floor(ctx.sampleRate * 0.065);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (bufferSize * 0.25));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.05);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    src.connect(filter).connect(gain).connect(this.outputNode ?? ctx.destination);
    src.start(now);
  }

  private playChipClink(ctx: AudioContext, now: number, count: number, pitchMult = 1): void {
    const dest = this.outputNode ?? ctx.destination;
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.065;
      const freqs = [(2450 + i * 180) * pitchMult, (3890 + i * 120) * pitchMult];
      for (const f of freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = this.soundPack === 'cyber' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.07);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.085);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.09);
      }
    }
  }

  private playWoodTap(ctx: AudioContext, now: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.055);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(this.outputNode ?? ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  private playFoldSwoosh(ctx: AudioContext, now: number): void {
    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.13);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter).connect(gain).connect(this.outputNode ?? ctx.destination);
    src.start(now);
  }

  private playTurnChime(ctx: AudioContext, now: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
    osc.connect(gain).connect(this.outputNode ?? ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  private playSubThump(ctx: AudioContext, now: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.25);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain).connect(this.outputNode ?? ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  private playWinFanfare(ctx: AudioContext, now: number): void {
    const dest = this.outputNode ?? ctx.destination;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      osc.connect(gain).connect(dest);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  private playEliminationToll(ctx: AudioContext, now: number): void {
    const dest = this.outputNode ?? ctx.destination;
    const notes = [220, 185, 146.8];
    notes.forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.36);
      osc.connect(filter).connect(gain).connect(dest);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  private playUiTick(ctx: AudioContext, now: number, pitchMult = 1): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(720 * pitchMult, now + 0.025);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
    osc.connect(gain).connect(this.outputNode ?? ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  private playRewardClaim(ctx: AudioContext, now: number): void {
    const dest = this.outputNode ?? ctx.destination;
    const notes = [659.25, 880, 1174.66];
    notes.forEach((freq, i) => {
      const t = now + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.28);
      osc.connect(gain).connect(dest);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}

export const soundEngine = new CasinoSoundEngine();
