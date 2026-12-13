import { buildCoinAudioNotes } from './rewardBurstLogic';

class RewardCoinAudio {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playCoinSound(kind: 'coin' | 'jackpot' = 'coin') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = buildCoinAudioNotes(kind);

    for (const note of notes) {
      const start = now + note.offsetSec;
      const end = start + note.durationSec;

      // Fundamental warm metallic bell sine
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, start);
      master.gain.linearRampToValueAtTime(note.gain, start + 0.008);
      master.gain.exponentialRampToValueAtTime(0.0001, end);
      master.connect(ctx.destination);

      const fundamental = ctx.createOscillator();
      fundamental.type = 'sine';
      fundamental.frequency.setValueAtTime(note.freq, start);
      fundamental.connect(master);
      fundamental.start(start);
      fundamental.stop(end + 0.02);

      // Sparkling high metallic overtone shimmer
      const shimmerGain = ctx.createGain();
      shimmerGain.gain.setValueAtTime(0.0001, start);
      shimmerGain.gain.linearRampToValueAtTime(note.gain * 0.36, start + 0.005);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + note.durationSec * 0.72);
      shimmerGain.connect(ctx.destination);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(note.overtoneFreq, start);
      overtone.connect(shimmerGain);
      overtone.start(start);
      overtone.stop(end + 0.02);
    }
  }
}

export const rewardAudio = new RewardCoinAudio();
