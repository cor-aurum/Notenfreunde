import { Injectable, inject } from '@angular/core';
import { ProgressStore } from '../state/progress-store';

/** Erzeugt alle Klänge per Web Audio, ganz ohne Audiodateien. */
@Injectable({ providedIn: 'root' })
export class Sound {
  private readonly store = inject(ProgressStore);
  private ctx?: AudioContext;

  /** Ein weicher Blechbläserton für die MIDI-Note. */
  playNote(midiNote: number, duration = 1.1): void {
    const ctx = this.context();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = 440 * 2 ** ((midiNote - 69) / 12);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(freq * 1.2, now);
    filter.frequency.linearRampToValueAtTime(freq * 7, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(freq * 3.5, now + 0.4);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.06);
    gain.gain.setValueAtTime(0.3, now + duration - 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const vibrato = ctx.createOscillator();
    const vibratoDepth = ctx.createGain();
    vibrato.frequency.value = 5;
    vibratoDepth.gain.setValueAtTime(0, now);
    vibratoDepth.gain.linearRampToValueAtTime(freq * 0.006, now + 0.5);
    vibrato.connect(vibratoDepth);

    for (const [type, detune, level] of [
      ['sawtooth', 0, 0.7],
      ['square', 4, 0.25],
    ] as const) {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = detune;
      oscGain.gain.value = level;
      vibratoDepth.connect(osc.frequency);
      osc.connect(oscGain).connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    }
    vibrato.start(now);
    vibrato.stop(now + duration + 0.05);
    filter.connect(gain).connect(ctx.destination);
  }

  /** Fröhliches Dreiklang-Glitzern bei richtigen Antworten. */
  success(): void {
    [72, 76, 79, 84].forEach((m, i) => this.blip(m, i * 0.08, 0.18, 'triangle'));
  }

  /** Freundliches „Hoppla“ bei falschen Antworten. */
  oops(): void {
    this.blip(64, 0, 0.16, 'sine');
    this.blip(60, 0.14, 0.24, 'sine');
  }

  fanfare(): void {
    [67, 72, 76, 79, 76, 79, 84].forEach((m, i) =>
      this.blip(m, i * 0.12, i === 6 ? 0.6 : 0.14, 'triangle'),
    );
  }

  private blip(midiNote: number, delay: number, length: number, type: OscillatorType): void {
    const ctx = this.context();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = 440 * 2 ** ((midiNote - 69) / 12);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  private context(): AudioContext | undefined {
    if (!this.store.settings().soundOn || typeof AudioContext === 'undefined') {
      return undefined;
    }
    this.ctx ??= new AudioContext();
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }
}
