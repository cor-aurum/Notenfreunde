import { Injectable, inject } from '@angular/core';
import { ProgressStore } from '../state/progress-store';

/** Pause zwischen cancel() und speak(); direkt danach verschluckt Chrome den Anfang oder bricht ab. */
const RESTART_DELAY_MS = 120;

/** Liest Aufgaben und Lob vor, damit auch Kinder mitspielen können, die noch nicht lesen. */
@Injectable({ providedIn: 'root' })
export class Speech {
  private readonly store = inject(ProgressStore);
  private voice?: SpeechSynthesisVoice;
  /**
   * Hält die laufende Äußerung fest. Ohne Referenz räumt Chrome sie mitten im Satz per
   * Garbage Collection weg, und die Ausgabe bricht ab.
   */
  private current?: SpeechSynthesisUtterance;
  private pending?: ReturnType<typeof setTimeout>;

  constructor() {
    if (this.supported()) {
      this.chooseVoice();
      speechSynthesis.addEventListener('voiceschanged', () => this.chooseVoice());
    }
  }

  say(text: string): void {
    if (!this.store.settings().speechOn || !this.supported()) {
      return;
    }
    clearTimeout(this.pending);
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel();
      this.pending = setTimeout(() => this.speak(text), RESTART_DELAY_MS);
    } else {
      this.speak(text);
    }
  }

  /** Tonnamen so schreiben, dass die Sprachausgabe sie richtig ausspricht. */
  spoken(name: string): string {
    const base = name.replace(/'/g, '');
    return base.length === 1 ? base.toUpperCase() : base.charAt(0).toUpperCase() + base.slice(1);
  }

  private speak(text: string): void {
    const utterance = new SpeechSynthesisUtterance(this.withEnding(text));
    utterance.lang = 'de-DE';
    utterance.rate = 0.9;
    if (this.voice) {
      utterance.voice = this.voice;
    }
    utterance.onend = utterance.onerror = () => {
      if (this.current === utterance) this.current = undefined;
    };
    this.current = utterance;
    speechSynthesis.speak(utterance);
  }

  /** Ein Satzende lässt die Stimme ausklingen, statt das letzte Wort abzuschneiden. */
  private withEnding(text: string): string {
    const trimmed = text.trim();
    return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
  }

  /**
   * Bevorzugt lokal installierte deutsche Stimmen. Online-Stimmen (z. B. „Google Deutsch“)
   * laden über das Netz nach und brechen in Chrome gern mitten im Satz ab.
   */
  private chooseVoice(): void {
    const german = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('de'));
    this.voice = german.find((v) => v.localService) ?? german[0];
  }

  private supported(): boolean {
    return typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  }
}
