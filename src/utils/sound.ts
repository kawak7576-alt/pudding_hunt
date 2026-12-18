class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', delay = 0, gainPeak = 0.08): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playTap(): void {
    this.playTone(520, 0.07, 'triangle', 0, 0.05);
  }

  playFlip(): void {
    this.playTone(440, 0.09, 'sine', 0, 0.06);
    this.playTone(660, 0.12, 'sine', 0.05, 0.06);
  }

  playNight(): void {
    this.playTone(392, 0.16, 'sine', 0, 0.05);
    this.playTone(330, 0.22, 'sine', 0.1, 0.05);
  }

  playFoundPudding(): void {
    this.playTone(523.25, 0.12, 'triangle', 0, 0.08);
    this.playTone(659.25, 0.12, 'triangle', 0.09, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.18, 0.09);
    this.playTone(1046.5, 0.28, 'sine', 0.28, 0.08);
  }

  playEmptySearch(): void {
    this.playTone(349.23, 0.12, 'sine', 0, 0.05);
    this.playTone(293.66, 0.18, 'sine', 0.1, 0.05);
  }

  playPhaseAdvance(): void {
    this.playTone(587.33, 0.1, 'sine', 0, 0.06);
    this.playTone(783.99, 0.15, 'sine', 0.07, 0.06);
  }
}

export const sound = new SoundEngine();
