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
  private ambientNodes: { oscs: OscillatorNode[]; gain: GainNode } | null = null;
  public muted = false;
  public volume = 0.8; // 0..1
  public soundPack: 'casino' | 'cyber' | 'soft' = 'casino';
  public uiClickSounds = true;
  public ambientLounge = false;

  public configure(opts: {
    muted?: boolean;
    volume?: number;
    soundPack?: 'casino' | 'cyber' | 'soft';
    uiClickSounds?: boolean;
    ambientLounge?: boolean;
  }): void {
    if (opts.muted !== undefined) {
      this.muted = opts.muted;
      if (this.muted) this.stopAmbientLounge();
      else if (this.ambientLounge) this.startAmbientLounge();
    }
    if (opts.volume !== undefined) {
      this.volume = Math.max(0, Math.min(1, opts.volume));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
    }
    if (opts.soundPack !== undefined) this.soundPack = opts.soundPack;
    if (opts.uiClickSounds !== undefined) this.uiClickSounds = opts.uiClickSounds;
    if (opts.ambientLounge !== undefined) {
      this.ambientLounge = opts.ambientLounge;
      if (this.ambientLounge && !this.muted) this.startAmbientLounge();
      else this.stopAmbientLounge();
    }
  }

  public startAmbientLounge(): void {
    if (this.ambientNodes || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.024, ctx.currentTime + 1.2);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.connect(gain).connect(this.outputNode ?? ctx.destination);

      // Warm midnight jazz-lounge minor-9th drone pad (A2, E3, B3, C#4)
      const freqs = [110, 164.81, 246.94, 277.18];
      const oscs = freqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (idx - 1.5) * 4;
        osc.connect(filter);
        osc.start();
        return osc;
      });
      this.ambientNodes = { oscs, gain };
    } catch {
      // Ignore autoplay blocks until user gesture
    }
  }

  public stopAmbientLounge(): void {
    if (!this.ambientNodes) return;
    const { oscs, gain } = this.ambientNodes;
    this.ambientNodes = null;
    try {
      const now = this.ctx?.currentTime ?? 0;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.12);
      setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // ignore
          }
        });
      }, 400);
    } catch {
      // ignore
    }
  }

  public playSynthNote(freq: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);
      gain.gain.setValueAtTime(0.095, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
      osc.connect(gain).connect(this.outputNode ?? ctx.destination);
      osc2.connect(gain);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.44);
      osc2.stop(now + 0.44);
    } catch {
      // ignore
    }
  }

  public playChipRiffle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.outputNode ?? ctx.destination;
    try {
      for (let i = 0; i < 6; i++) {
        const t = now + i * 0.036;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2600 + i * 190, t);
        osc.frequency.exponentialRampToValueAtTime(1900, t + 0.04);
        gain.gain.setValueAtTime(0.055, t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.048);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.055);
      }
    } catch {
      // ignore
    }
  }

  public playEasterEggChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.outputNode ?? ctx.destination;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    try {
      notes.forEach((f, idx) => {
        const t = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.46);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    } catch {
      // ignore
    }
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

  public playPortalWarp(direction: 'enter' | 'exit' = 'enter'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.outputNode ?? ctx.destination;
    try {
      // 1. Sub-bass dimensional whoosh sweep
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 6;
      if (direction === 'enter') {
        sub.frequency.setValueAtTime(52, now);
        sub.frequency.exponentialRampToValueAtTime(165, now + 0.62);
        sub.frequency.exponentialRampToValueAtTime(38, now + 1.05);
        lp.frequency.setValueAtTime(180, now);
        lp.frequency.exponentialRampToValueAtTime(2400, now + 0.6);
        lp.frequency.exponentialRampToValueAtTime(220, now + 1.1);
      } else {
        sub.frequency.setValueAtTime(140, now);
        sub.frequency.exponentialRampToValueAtTime(48, now + 0.85);
        lp.frequency.setValueAtTime(1800, now);
        lp.frequency.exponentialRampToValueAtTime(180, now + 0.9);
      }
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.exponentialRampToValueAtTime(0.16, now + 0.35);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      sub.connect(lp).connect(subGain).connect(dest);
      sub.start(now);
      sub.stop(now + 1.18);

      // 2. High-velocity crystalline card-riffle laser arpeggio
      const chord =
        direction === 'enter'
          ? [329.63, 440, 554.37, 659.25, 880, 1108.73, 1318.51]
          : [1318.51, 987.77, 783.99, 659.25, 440, 329.63];
      chord.forEach((freq, i) => {
        const t = now + 0.12 + i * 0.068;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.02, t + 0.3);
        g.gain.setValueAtTime(0.068, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.38);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.4);
      });

      // 3. Vault lock-in impact chime at peak
      const impactTime = now + 0.62;
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(145, impactTime);
      boom.frequency.exponentialRampToValueAtTime(34, impactTime + 0.42);
      boomGain.gain.setValueAtTime(0.24, impactTime);
      boomGain.gain.exponentialRampToValueAtTime(0.001, impactTime + 0.45);
      boom.connect(boomGain).connect(dest);
      boom.start(impactTime);
      boom.stop(impactTime + 0.48);
    } catch {
      // ignore audio context errors
    }
  }

  public playBlackjackFanfare(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.outputNode ?? ctx.destination;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    try {
      notes.forEach((freq, i) => {
        const t = now + i * 0.06;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.48);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    } catch {
      // ignore
    }
  }

  public playDealerPeek(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.outputNode ?? ctx.destination;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      osc.connect(g).connect(dest);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // ignore
    }
  }

  public playZapShock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.outputNode ?? ctx.destination;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.22);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g).connect(dest);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new CasinoSoundEngine();
