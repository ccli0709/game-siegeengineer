class SoundSynthImpl {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType = 'square',
    gainVal = 0.09
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  punch(): void {
    this.tone(240, 75, 0.09, 'square', 0.08);
  }

  heavyHit(): void {
    this.tone(150, 42, 0.16, 'sawtooth', 0.12);
  }

  dash(): void {
    this.tone(440, 760, 0.1, 'triangle', 0.07);
  }

  jump(): void {
    this.tone(220, 480, 0.11, 'square', 0.06);
  }

  transform(): void {
    this.tone(180, 520, 0.22, 'sawtooth', 0.11);
    setTimeout(() => this.tone(360, 740, 0.18, 'square', 0.08), 80);
  }

  pickup(): void {
    this.tone(520, 880, 0.12, 'triangle', 0.08);
  }

  hurt(): void {
    this.tone(190, 60, 0.18, 'sawtooth', 0.11);
  }

  oracle(): void {
    this.tone(440, 660, 0.12, 'triangle', 0.08);
    setTimeout(() => this.tone(660, 990, 0.18, 'triangle', 0.08), 110);
  }

  bossAlarm(): void {
    this.tone(320, 220, 0.25, 'sawtooth', 0.1);
    setTimeout(() => this.tone(320, 220, 0.25, 'sawtooth', 0.1), 280);
  }
}

export const SoundSynth = new SoundSynthImpl();
