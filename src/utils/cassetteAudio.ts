import {
  buildMechanicalFoleySteps,
  MechanicalFoleyKind,
} from './cassetteDeckLogic';

class CassetteMechanicalAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || !this.enabled) return null;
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
      if (!this.noiseBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 0.4);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) {
          ch[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public play(action: MechanicalFoleyKind) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const steps = buildMechanicalFoleySteps(action);

    for (const step of steps) {
      const start = now + step.offsetSec;
      const end = start + step.durationSec;
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.0001, start);
      gainNode.gain.linearRampToValueAtTime(step.gain, start + Math.min(0.008, step.durationSec * 0.2));
      gainNode.gain.exponentialRampToValueAtTime(0.0001, end);
      gainNode.connect(ctx.destination);

      if (step.kind === 'tone') {
        const osc = ctx.createOscillator();
        osc.type = step.wave || 'triangle';
        osc.frequency.setValueAtTime(step.startFreq, start);
        osc.frequency.exponentialRampToValueAtTime(step.endFreq, end);
        osc.connect(gainNode);
        osc.start(start);
        osc.stop(end + 0.01);
      } else if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = step.q ?? 1.5;
        filter.frequency.setValueAtTime(step.startFreq, start);
        filter.frequency.exponentialRampToValueAtTime(step.endFreq, end);
        src.connect(filter);
        filter.connect(gainNode);
        src.start(start);
        src.stop(end + 0.01);
      }
    }
  }

  public playEject() {
    this.play('eject');
  }

  public playInsert() {
    this.play('insert');
  }

  public playButtonClick() {
    this.play('button');
  }
}

export const cassetteAudio = new CassetteMechanicalAudio();
