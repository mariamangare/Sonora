import { SynthPreset } from '../types';

/**
 * Lightweight Web Audio API music generator so every track plays pleasant,
 * distinct, rhythmic looping compositions with zero external MP3 dependencies.
 */
class SonoraAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stepTimer: number | null = null;
  private currentStep = 0;
  private volume = 0.72;
  private muted = false;
  private isPlaying = false;
  private preset: SynthPreset = 'afrobeats';
  private bpm = 104;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.25;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume * 0.25,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume * 0.25,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public start(preset: SynthPreset, bpm = 104) {
    this.preset = preset;
    this.bpm = Math.max(60, Math.min(160, bpm));
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.isPlaying = true;
    const stepMs = (60 / this.bpm / 2) * 1000;
    this.triggerStep();
    this.stepTimer = window.setInterval(() => {
      if (this.isPlaying) {
        this.triggerStep();
      }
    }, stepMs);
  }

  public stop() {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.preset === 'electro' ? 2400 : 1400, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playKick(gainPeak = 0.7) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  private playHiHat(gainPeak = 0.09) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.05);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  private triggerStep() {
    const s = this.currentStep % 16;
    this.currentStep += 1;

    switch (this.preset) {
      case 'afrobeats': {
        const bass = [130.81, 0, 0, 146.83, 0, 0, 110.0, 0, 130.81, 0, 0, 164.81, 0, 0, 98.0, 0];
        const melody = [523.25, 0, 659.25, 0, 587.33, 523.25, 0, 392.0, 440.0, 0, 523.25, 0, 587.33, 0, 493.88, 0];
        if (s === 0 || s === 3 || s === 6 || s === 10 || s === 12) this.playKick(0.55);
        if (s % 2 === 1 || s === 14) this.playHiHat(0.07);
        if (bass[s]) this.playTone(bass[s], 0.35, 'triangle', 0.35);
        if (melody[s]) this.playTone(melody[s], 0.25, 'sine', 0.16);
        break;
      }
      case 'acoustic': {
        const chords = [
          [261.63, 329.63, 392.0],
          [220.0, 261.63, 329.63],
          [174.61, 220.0, 261.63],
          [196.0, 246.94, 293.66],
        ];
        const chord = chords[Math.floor(s / 4) % chords.length];
        if (s % 4 === 0) this.playTone(chord[0] / 2, 0.9, 'triangle', 0.28);
        if (s % 2 === 0) this.playTone(chord[s % 3], 0.45, 'triangle', 0.15);
        if (s % 4 === 2) this.playTone(chord[2] * 2, 0.35, 'sine', 0.08);
        break;
      }
      case 'rnb': {
        const pads = [
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 349.23],
          [164.81, 196.0, 246.94, 293.66],
        ];
        const chord = pads[Math.floor(s / 4) % pads.length];
        if (s === 0 || s === 8) this.playKick(0.45);
        if (s === 4 || s === 12) this.playHiHat(0.06);
        if (s % 4 === 0) {
          chord.forEach((f) => this.playTone(f, 0.95, 'sine', 0.09));
        }
        if (s === 6 || s === 14) this.playTone(chord[3] * 1.5, 0.4, 'sine', 0.08);
        break;
      }
      case 'electro': {
        const seq = [110, 110, 130.81, 110, 146.83, 110, 164.81, 130.81];
        if (s % 4 === 0) this.playKick(0.65);
        if (s % 2 === 0) this.playHiHat(0.08);
        this.playTone(seq[s % seq.length], 0.2, 'sawtooth', 0.12);
        if (s === 0 || s === 8) this.playTone(seq[s % seq.length] * 4, 0.45, 'triangle', 0.09);
        break;
      }
      case 'hiphop': {
        const bass = [98, 0, 0, 98, 0, 0, 116.54, 0, 87.31, 0, 0, 87.31, 0, 0, 110, 0];
        if (s === 0 || s === 7 || s === 10) this.playKick(0.65);
        if (s % 2 === 0) this.playHiHat(0.08);
        if (bass[s]) this.playTone(bass[s], 0.4, 'triangle', 0.36);
        if (s === 4 || s === 12) this.playTone(392, 0.18, 'sine', 0.1);
        break;
      }
      case 'jazz': {
        const walking = [146.83, 174.61, 196.0, 207.65, 220.0, 196.0, 164.81, 130.81];
        if (s % 2 === 0) this.playTone(walking[(s / 2) % walking.length], 0.45, 'triangle', 0.22);
        if (s === 0 || s === 6 || s === 12) {
          this.playTone(349.23, 0.7, 'sine', 0.07);
          this.playTone(440.0, 0.7, 'sine', 0.06);
        }
        if (s % 4 === 2) this.playHiHat(0.05);
        break;
      }
      case 'podcast':
      default: {
        if (s % 8 === 0) {
          this.playTone(196.0, 1.4, 'sine', 0.08);
          this.playTone(293.66, 1.4, 'sine', 0.05);
        }
        break;
      }
    }
  }
}

export const audioEngine = new SonoraAudioEngine();

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
