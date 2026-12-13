import { AmbientTrackId, MixerTrack, StoryFoleyId } from '../types';
import {
  isNativeApp,
  speakNativeChinese,
  stopNativeSpeaking,
} from './nativeBridge';

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private foleyGain: GainNode | null = null;
  private noiseCache: Partial<Record<'white' | 'pink' | 'brown', AudioBuffer>> =
    {};
  private trackNodes: Partial<
    Record<
      AmbientTrackId,
      {
        gain: GainNode;
        cleanup: () => void;
      }
    >
  > = {};
  private isStarted = false;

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

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.36;
        this.masterGain.connect(this.ctx.destination);

        this.foleyGain = this.ctx.createGain();
        this.foleyGain.gain.value = 0.42;
        this.foleyGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(
    ctx: AudioContext,
    type: 'white' | 'pink' | 'brown'
  ): AudioBuffer {
    const cached = this.noiseCache[type];
    if (cached && cached.sampleRate === ctx.sampleRate) {
      return cached;
    }
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let lastOut = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'white') {
        data[i] = white * 0.5;
      } else if (type === 'pink') {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
      } else {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.4;
      }
    }
    this.noiseCache[type] = buffer;
    return buffer;
  }

  private initTrack(id: AmbientTrackId) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.trackNodes[id]) return;

    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.masterGain);

    if (id === 'rain') {
      // Soft window rain bed + gentle randomized droplet plinks
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx, 'pink');
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 1450;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 260;

      src.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(gain);
      src.start();

      const dropTimer = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (gain.gain.value < 0.01) return;
        if (Math.random() > 0.62) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const dropGain = this.ctx.createGain();
        const baseFreq = 1350 + Math.random() * 1100;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.055);
        dropGain.gain.setValueAtTime(0.0008, now);
        dropGain.gain.exponentialRampToValueAtTime(0.045, now + 0.012);
        dropGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
        osc.connect(dropGain);
        dropGain.connect(gain);
        osc.start(now);
        osc.stop(now + 0.085);
      }, 240);

      this.trackNodes[id] = {
        gain,
        cleanup: () => {
          window.clearInterval(dropTimer);
          try {
            src.stop();
          } catch {}
        },
      };
    } else if (id === 'fire') {
      // Warm fireplace rumble + organic wood-ember crackles
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx, 'brown');
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 390;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.28;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 95;
      lfo.connect(lfoDepth);
      lfoDepth.connect(lowpass.frequency);

      src.connect(lowpass);
      lowpass.connect(gain);
      src.start();
      lfo.start();

      const crackleTimer = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (gain.gain.value < 0.01) return;
        if (Math.random() > 0.52) return;
        const now = this.ctx.currentTime;
        const burst = this.ctx.createBufferSource();
        burst.buffer = this.getNoiseBuffer(this.ctx, 'white');
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 2100 + Math.random() * 2200;
        hp.Q.value = 3.2;

        const burstGain = this.ctx.createGain();
        const peak = 0.05 + Math.random() * 0.08;
        burstGain.gain.setValueAtTime(0.001, now);
        burstGain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
        burstGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

        burst.connect(hp);
        hp.connect(burstGain);
        burstGain.connect(gain);
        burst.start(now, Math.random() * 2, 0.045);
      }, 280);

      this.trackNodes[id] = {
        gain,
        cleanup: () => {
          window.clearInterval(crackleTimer);
          try {
            src.stop();
            lfo.stop();
          } catch {}
        },
      };
    } else if (id === 'cricket') {
      // Realistic summer night rhythmic cricket stridulation bursts
      const chirpTimer = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (gain.gain.value < 0.01) return;
        const now = this.ctx.currentTime;
        const baseFreq = 4080 + (Math.random() - 0.5) * 160;
        const pulses = Math.random() > 0.35 ? 3 : 2;
        for (let p = 0; p < pulses; p++) {
          const t0 = now + p * 0.075;
          const osc = this.ctx.createOscillator();
          const overtone = this.ctx.createOscillator();
          const pulseGain = this.ctx.createGain();
          osc.type = 'sine';
          overtone.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, t0);
          overtone.frequency.setValueAtTime(baseFreq * 1.09, t0);
          pulseGain.gain.setValueAtTime(0.0008, t0);
          pulseGain.gain.exponentialRampToValueAtTime(0.055, t0 + 0.015);
          pulseGain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.052);
          osc.connect(pulseGain);
          overtone.connect(pulseGain);
          pulseGain.connect(gain);
          osc.start(t0);
          overtone.start(t0);
          osc.stop(t0 + 0.058);
          overtone.stop(t0 + 0.058);
        }
      }, 980);

      this.trackNodes[id] = {
        gain,
        cleanup: () => {
          window.clearInterval(chirpTimer);
        },
      };
    } else if (id === 'lullaby') {
      // Warm celesta / music-box lullaby with soft octave shimmer
      const melody = [
        523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 659.25, 523.25,
      ];
      let step = 0;
      const interval = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (gain.gain.value < 0.008) return;
        const now = this.ctx.currentTime;
        const freq = melody[step % melody.length];

        const osc = this.ctx.createOscillator();
        const shimmer = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        const shimmerGain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        shimmer.type = 'triangle';
        shimmer.frequency.setValueAtTime(freq * 2, now);

        noteGain.gain.setValueAtTime(0.001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.14, now + 0.025);
        noteGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

        shimmerGain.gain.setValueAtTime(0.0005, now);
        shimmerGain.gain.exponentialRampToValueAtTime(0.028, now + 0.015);
        shimmerGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);

        osc.connect(noteGain);
        shimmer.connect(shimmerGain);
        shimmerGain.connect(noteGain);
        noteGain.connect(gain);

        osc.start(now);
        shimmer.start(now);
        osc.stop(now + 1.3);
        shimmer.stop(now + 0.5);
        step += 1;
      }, 1300);

      this.trackNodes[id] = {
        gain,
        cleanup: () => {
          window.clearInterval(interval);
        },
      };
    } else if (id === 'ocean') {
      // Rolling deep-sea tide swell with slow breathing surf crest
      const brownSrc = ctx.createBufferSource();
      brownSrc.buffer = this.getNoiseBuffer(ctx, 'brown');
      brownSrc.loop = true;

      const pinkSrc = ctx.createBufferSource();
      pinkSrc.buffer = this.getNoiseBuffer(ctx, 'pink');
      pinkSrc.loop = true;

      const swellFilter = ctx.createBiquadFilter();
      swellFilter.type = 'lowpass';
      swellFilter.frequency.value = 420;
      swellFilter.Q.value = 0.9;

      const surfGain = ctx.createGain();
      surfGain.gain.value = 0.25;

      const waveLfo = ctx.createOscillator();
      waveLfo.type = 'sine';
      waveLfo.frequency.value = 0.11; // ~9s calm ocean breathing cycle

      const freqMod = ctx.createGain();
      freqMod.gain.value = 260;
      waveLfo.connect(freqMod);
      freqMod.connect(swellFilter.frequency);

      const ampMod = ctx.createGain();
      ampMod.gain.value = 0.16;
      waveLfo.connect(ampMod);
      ampMod.connect(surfGain.gain);

      brownSrc.connect(swellFilter);
      pinkSrc.connect(surfGain);
      surfGain.connect(swellFilter);
      swellFilter.connect(gain);

      brownSrc.start();
      pinkSrc.start();
      waveLfo.start();

      this.trackNodes[id] = {
        gain,
        cleanup: () => {
          try {
            brownSrc.stop();
            pinkSrc.stop();
            waveLfo.stop();
          } catch {}
        },
      };
    } else if (id === 'wind') {
      // Sweeping forest pine breeze & rustling leaves
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx, 'pink');
      src.loop = true;

      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 420;
      bp1.Q.value = 2.1;

      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 920;
      bp2.Q.value = 2.6;

      const lfo1 = ctx.createOscillator();
      lfo1.type = 'sine';
      lfo1.frequency.value = 0.16;
      const lfo1Depth = ctx.createGain();
      lfo1Depth.gain.value = 180;
      lfo1.connect(lfo1Depth);
      lfo1Depth.connect(bp1.frequency);

      const lfo2 = ctx.createOscillator();
      lfo2.type = 'sine';
      lfo2.frequency.value = 0.23;
      const lfo2Depth = ctx.createGain();
      lfo2Depth.gain.value = 240;
      lfo2.connect(lfo2Depth);
      lfo2Depth.connect(bp2.frequency);

      const leafGain = ctx.createGain();
      leafGain.gain.value = 0.48;

      src.connect(bp1);
      src.connect(bp2);
      bp1.connect(gain);
      bp2.connect(leafGain);
      leafGain.connect(gain);

      src.start();
      lfo1.start();
      lfo2.start();

      this.trackNodes[id] = {
        gain,
        cleanup: () => {
          try {
            src.stop();
            lfo1.stop();
            lfo2.stop();
          } catch {}
        },
      };
    } else if (id === 'stream') {
      // Babbling mountain brook + crystalline pebble water plops
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx, 'pink');
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 780;
      bp.Q.value = 1.1;

      const bedGain = ctx.createGain();
      bedGain.gain.value = 0.72;

      src.connect(bp);
      bp.connect(bedGain);
      bedGain.connect(gain);
      src.start();

      const plopTimer = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (gain.gain.value < 0.01) return;
        if (Math.random() > 0.68) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const plopGain = this.ctx.createGain();
        const fStart = 520 + Math.random() * 540;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fStart, now);
        osc.frequency.exponentialRampToValueAtTime(fStart * 1.65, now + 0.075);
        plopGain.gain.setValueAtTime(0.0008, now);
        plopGain.gain.exponentialRampToValueAtTime(0.055, now + 0.018);
        plopGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
        osc.connect(plopGain);
        plopGain.connect(gain);
        osc.start(now);
        osc.stop(now + 0.1);
      }, 210);

      this.trackNodes[id] = {
        gain,
        cleanup: () => {
          window.clearInterval(plopTimer);
          try {
            src.stop();
          } catch {}
        },
      };
    } else if (id === 'chime') {
      // Starry glass wind chime (pentatonic shimmering harmonics)
      const pentatonic = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];
      const chimeTimer = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (gain.gain.value < 0.01) return;
        if (Math.random() > 0.62) return;
        const now = this.ctx.currentTime;
        const count = Math.random() > 0.55 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const t0 = now + i * 0.18;
          const freq =
            pentatonic[Math.floor(Math.random() * pentatonic.length)];
          const osc1 = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const env = this.ctx.createGain();
          osc1.type = 'sine';
          osc2.type = 'sine';
          osc1.frequency.setValueAtTime(freq, t0);
          osc2.frequency.setValueAtTime(freq * 1.004, t0);
          env.gain.setValueAtTime(0.0006, t0);
          env.gain.exponentialRampToValueAtTime(0.065, t0 + 0.02);
          env.gain.exponentialRampToValueAtTime(0.0006, t0 + 1.85);
          osc1.connect(env);
          osc2.connect(env);
          env.connect(gain);
          osc1.start(t0);
          osc2.start(t0);
          osc1.stop(t0 + 1.9);
          osc2.stop(t0 + 1.9);
        }
      }, 1650);

      this.trackNodes[id] = {
        gain,
        cleanup: () => {
          window.clearInterval(chimeTimer);
        },
      };
    }
  }

  public startAndSync(tracks: MixerTrack[], enabled: boolean) {
    if (!enabled) {
      this.stopAll();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.isStarted = true;
    tracks.forEach((t) => {
      this.initTrack(t.id);
      const node = this.trackNodes[t.id];
      if (node) {
        const target = t.active ? (t.vol / 100) * 0.45 : 0;
        node.gain.gain.setTargetAtTime(target, ctx.currentTime, 0.16);
      }
    });
  }

  public syncIfActive(tracks: MixerTrack[]) {
    if (!this.isStarted || !this.ctx) return;
    tracks.forEach((t) => {
      this.initTrack(t.id);
      const node = this.trackNodes[t.id];
      if (node && this.ctx) {
        const target = t.active ? (t.vol / 100) * 0.45 : 0;
        node.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
      }
    });
  }

  public setFadeMultiplier(multiplier: number) {
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(
      Math.max(0, Math.min(1, multiplier)) * 0.36,
      this.ctx.currentTime,
      0.2
    );
  }

  public stopAll() {
    this.isStarted = false;
    if (!this.ctx) return;
    Object.values(this.trackNodes).forEach((n) => {
      if (n && this.ctx) {
        n.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      }
    });
  }

  /**
   * Procedural interactive story foley synthesizer (works offline & independently of continuous ambient mute)
   */
  public playStoryFoley(sfxId: StoryFoleyId) {
    const ctx = this.ensureContext();
    if (!ctx || !this.foleyGain) return;
    const now = ctx.currentTime;
    const dest = this.foleyGain;

    if (sfxId === 'owl') {
      // Two-part hollow forest owl hoot: "hoo... hoo-hooo"
      const hoots = [
        { start: 0, dur: 0.24, f0: 405, f1: 375, amp: 0.28 },
        { start: 0.36, dur: 0.16, f0: 418, f1: 405, amp: 0.22 },
        { start: 0.56, dur: 0.48, f0: 412, f1: 350, amp: 0.32 },
      ];
      hoots.forEach((h) => {
        const t0 = now + h.start;
        const osc = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();

        osc.type = 'sine';
        sub.type = 'triangle';
        osc.frequency.setValueAtTime(h.f0, t0);
        osc.frequency.exponentialRampToValueAtTime(h.f1, t0 + h.dur);
        sub.frequency.setValueAtTime(h.f0 * 2, t0);
        sub.frequency.exponentialRampToValueAtTime(h.f1 * 2, t0 + h.dur);

        lp.type = 'lowpass';
        lp.frequency.value = 720;

        env.gain.setValueAtTime(0.001, t0);
        env.gain.exponentialRampToValueAtTime(h.amp, t0 + 0.045);
        env.gain.exponentialRampToValueAtTime(0.001, t0 + h.dur);

        const subGain = ctx.createGain();
        subGain.gain.value = 0.18;

        osc.connect(lp);
        sub.connect(subGain);
        subGain.connect(lp);
        lp.connect(env);
        env.connect(dest);

        osc.start(t0);
        sub.start(t0);
        osc.stop(t0 + h.dur + 0.03);
        sub.stop(t0 + h.dur + 0.03);
      });
    } else if (sfxId === 'whale') {
      // Ethereal deep-sea whale call with warm underwater resonance
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const env = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(278, now + 0.55);
      osc.frequency.exponentialRampToValueAtTime(235, now + 1.05);
      osc.frequency.exponentialRampToValueAtTime(158, now + 1.55);

      harm.frequency.setValueAtTime(370, now);
      harm.frequency.exponentialRampToValueAtTime(556, now + 0.55);
      harm.frequency.exponentialRampToValueAtTime(316, now + 1.55);

      lp.type = 'lowpass';
      lp.frequency.value = 540;
      harmGain.gain.value = 0.16;

      env.gain.setValueAtTime(0.001, now);
      env.gain.exponentialRampToValueAtTime(0.34, now + 0.26);
      env.gain.exponentialRampToValueAtTime(0.18, now + 1.05);
      env.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

      osc.connect(lp);
      harm.connect(harmGain);
      harmGain.connect(lp);
      lp.connect(env);
      env.connect(dest);

      osc.start(now);
      harm.start(now);
      osc.stop(now + 1.65);
      harm.stop(now + 1.65);
    } else if (sfxId === 'bubble') {
      // 5 playful rising underwater bubbles
      const starts = [0, 0.11, 0.23, 0.37, 0.5];
      starts.forEach((offset, idx) => {
        const t0 = now + offset;
        const fBase = 310 + idx * 92;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fBase, t0);
        osc.frequency.exponentialRampToValueAtTime(fBase * 2.05, t0 + 0.085);
        env.gain.setValueAtTime(0.001, t0);
        env.gain.exponentialRampToValueAtTime(0.24, t0 + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
        osc.connect(env);
        env.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.11);
      });
    } else if (sfxId === 'page') {
      // Crisp realistic storybook paper page turn
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx, 'white');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(880, now);
      bp.frequency.exponentialRampToValueAtTime(2450, now + 0.12);
      bp.frequency.exponentialRampToValueAtTime(1150, now + 0.28);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, now);
      env.gain.exponentialRampToValueAtTime(0.26, now + 0.055);
      env.gain.exponentialRampToValueAtTime(0.14, now + 0.17);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      src.connect(bp);
      bp.connect(env);
      env.connect(dest);
      src.start(now, Math.random() * 1.5, 0.32);
    } else if (sfxId === 'chime-spark') {
      // Fairy-tale sparkling harp/celesta cascade
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((freq, idx) => {
        const t0 = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const env = ctx.createGain();
        const overGain = ctx.createGain();

        osc.type = 'sine';
        overtone.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        overtone.frequency.setValueAtTime(freq * 2, t0);
        overGain.gain.value = 0.16;

        env.gain.setValueAtTime(0.001, t0);
        env.gain.exponentialRampToValueAtTime(0.18, t0 + 0.015);
        env.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);

        osc.connect(env);
        overtone.connect(overGain);
        overGain.connect(env);
        env.connect(dest);

        osc.start(t0);
        overtone.start(t0);
        osc.stop(t0 + 0.7);
        overtone.stop(t0 + 0.7);
      });
    } else if (sfxId === 'footsteps') {
      // 3 gentle autumn-leaf footsteps crunching softly
      const steps = [0, 0.24, 0.49];
      steps.forEach((offset, idx) => {
        const t0 = now + offset;
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx, 'pink');

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1650 + idx * 180, t0);
        bp.Q.value = 1.9;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.001, t0);
        env.gain.exponentialRampToValueAtTime(0.28, t0 + 0.025);
        env.gain.exponentialRampToValueAtTime(0.09, t0 + 0.09);
        env.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);

        src.connect(bp);
        bp.connect(env);
        env.connect(dest);
        src.start(t0, Math.random() * 2, 0.18);
      });
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();

export function speakChinese(text: string, rate = 0.92, pitch = 1.08) {
  if (isNativeApp()) {
    void speakNativeChinese(text, rate, pitch);
    return;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = rate;
    utter.pitch = pitch;
    utter.volume = 0.85;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on unsupported environments
  }
}

export function stopSpeaking() {
  if (isNativeApp()) {
    void stopNativeSpeaking();
    return;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
