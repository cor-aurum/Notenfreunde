import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CLEFS, Clef } from '../music/clefs';
import { Fingering, PRESETS, presetById } from '../music/fingerings';
import { NOTES, Note, POSITIONS, Position, fullName, positionIndex, writtenPitch } from '../music/notes';
import { ProgressStore, Settings } from '../state/progress-store';
import { Grip } from '../ui/grip';

/** Einstellungen für Erwachsene, geschützt durch eine kleine Rechenaufgabe. */
@Component({
  selector: 'app-parents',
  imports: [RouterLink, Grip],
  template: `
    <h1>Für Eltern</h1>

    @if (!unlocked()) {
      <div class="card gate">
        <p>Bitte rechne: <strong>{{ a }} × {{ b }}</strong> = ?</p>
        <input type="number" inputmode="numeric" #answer (keydown.enter)="check(answer.value)" />
        <button type="button" class="btn primary" (click)="check(answer.value)">Weiter</button>
        @if (gateWrong()) {
          <p class="error">Leider falsch.</p>
        }
      </div>
    } @else {
      <section class="card">
        <h2>Allgemein</h2>
        <label class="row">
          <span>Name des Kindes</span>
          <input type="text" [value]="settings().playerName" (input)="set({ playerName: $any($event.target).value })" />
        </label>
        <label class="row">
          <span>Aufgaben pro Runde</span>
          <select (change)="set({ roundLength: +$any($event.target).value })">
            @for (n of [5, 10, 15, 20]; track n) {
              <option [value]="'' + n" [selected]="n === settings().roundLength">{{ n }}</option>
            }
          </select>
        </label>
        <label class="row check"><input type="checkbox" [checked]="settings().soundOn" (change)="set({ soundOn: $any($event.target).checked })" /> Töne abspielen</label>
        <label class="row check"><input type="checkbox" [checked]="settings().speechOn" (change)="set({ speechOn: $any($event.target).checked })" /> Texte vorlesen (Sprachausgabe des Geräts)</label>
        <label class="row check"><input type="checkbox" [checked]="settings().showNameInGripGame" (change)="set({ showNameInGripGame: $any($event.target).checked })" /> Im Spiel „Welcher Griff?“ den Notennamen anzeigen</label>
        <label class="row check"><input type="checkbox" [checked]="settings().unlockAll" (change)="set({ unlockAll: $any($event.target).checked })" /> Alle Stufen freischalten</label>
      </section>

      <section class="card">
        <h2>Notenschlüssel</h2>
        <p class="note">Nur eingeschaltete Schlüssel kann das Kind auf der Startseite wählen. Fortschritt und Sterne zählen je Schlüssel.</p>
        <div class="clef-list">
          @for (c of clefs; track c.id) {
            <label class="row check clef-option">
              <input
                type="checkbox"
                [checked]="isClefEnabled(c.id)"
                [disabled]="isClefEnabled(c.id) && store.enabledClefs().length === 1"
                (change)="store.setClefEnabled(c.id, $any($event.target).checked)"
              />
              <span class="glyph">{{ c.glyph }}</span> {{ c.name }}
            </label>
          }
        </div>
      </section>

      <section class="card">
        <h2>Tonumfang</h2>
        <p class="note">
          Welche Noten im Spiel vorkommen. Die Stufen 1–4 führen Schritt für Schritt an diesen Umfang heran,
          ab Stufe 5 gilt er ganz. Angegeben ist der Bassschlüssel, dahinter der Violinschlüssel (eine Oktave höher).
          Bei H/B entscheidet die Tonart, welcher Ton es ist.
        </p>
        <label class="row">
          <span>Tiefste Note</span>
          <select (change)="set({ rangeLow: $any($event.target).value })">
            @for (p of positions; track p.id; let i = $index) {
              <option [value]="p.id" [selected]="p.id === store.limits().low" [disabled]="i >= highIndex()">
                {{ positionLabel(p) }}
              </option>
            }
          </select>
        </label>
        <label class="row">
          <span>Höchste Note</span>
          <select (change)="set({ rangeHigh: $any($event.target).value })">
            @for (p of positions; track p.id; let i = $index) {
              <option [value]="p.id" [selected]="p.id === store.limits().high" [disabled]="i <= lowIndex()">
                {{ positionLabel(p) }}
              </option>
            }
          </select>
        </label>
        @if (!isDefaultRange()) {
          <button type="button" class="btn small" (click)="set({ rangeLow: 'F2', rangeHigh: 'F4' })">
            Zurück auf F bis f′
          </button>
        }
      </section>

      <section class="card">
        <h2>Instrument und Griffe</h2>
        <p class="note">
          Die Noten sind untransponiert notiert (Klang = Notation). Bass-, Tenor- und Altschlüssel zeigen dieselbe
          Tonhöhe, im Violinschlüssel steht jede Note eine Oktave höher und wird genauso gegriffen. Die Trompete
          liest den Violinschlüssel in Originallage und klingt deshalb eine Oktave höher als das Bariton.
          Die Tabelle zeigt die Griffe bzw. Zugpositionen für den Bassschlüssel; einzelne lassen sich durch Antippen ändern.
        </p>
        <label class="row">
          <span>Instrument</span>
          <select (change)="choosePreset($any($event.target).value)">
            @for (p of presets; track p.id) {
              <option [value]="p.id" [selected]="p.id === settings().instrumentId">{{ p.name }}</option>
            }
          </select>
        </label>
        @if (hasCustom()) {
          <p class="note">
            Eigene Griffe aktiv.
            <button type="button" class="btn small" (click)="set({ customFingerings: {} })">Auf Standard zurücksetzen</button>
          </p>
        }
        <div class="table">
          @for (n of notes; track n.id) {
            <div class="cell" [class.custom]="isCustom(n)">
              <div class="names">
                <strong>{{ bassName(n) }}</strong>
                <small>𝄞 {{ trebleName(n) }}</small>
              </div>
              <app-grip size="small" [interactive]="true" [value]="store.fingeringOf(n)" (valueChange)="setFingering(n, $event)" />
            </div>
          }
        </div>
      </section>

      <section class="card">
        <h2>Spielstand</h2>
        <p>Gesammelte Sterne: <strong>{{ store.totalStars() }}</strong>. Alles wird nur in diesem Browser gespeichert.</p>
        <div class="row">
          <button type="button" class="btn" (click)="showWelcome()">Ersteinrichtung erneut starten</button>
          <button type="button" class="btn danger" (click)="reset()">Spielstand löschen</button>
        </div>
      </section>
    }

    <a routerLink="/" class="btn back">⬅ Zurück</a>
  `,
  styles: `
    h1 { text-align: center; }
    h2 { margin-top: 0; }
    section { margin-bottom: 16px; }
    .gate { display: flex; flex-direction: column; align-items: center; gap: 10px; font-size: 1.3rem; }
    .gate input { font: 600 1.5rem var(--font); width: 120px; text-align: center; padding: 6px; border-radius: 12px; border: 2px solid #ccc; }
    .error { color: var(--bad); }
    .row { display: flex; align-items: center; gap: 12px; margin: 10px 0; flex-wrap: wrap; }
    .row > span { min-width: 170px; }
    .row input[type='text'], select { font: 1.05rem var(--font); padding: 6px 10px; border-radius: 10px; border: 2px solid #ddd; }
    .check input { width: 22px; height: 22px; }
    .note { color: #5b5346; }
    .table { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
    .cell app-grip { flex: 1; }
    .clef-list { display: flex; flex-wrap: wrap; gap: 4px 24px; }
    .clef-option .glyph { font-family: 'Noto Music', serif; font-size: 1.6rem; min-width: 1.6rem; text-align: center; }
    .row.check { flex-wrap: nowrap; }
    .cell { display: flex; align-items: center; gap: 8px; background: #faf7ef; border-radius: 14px; padding: 6px; }
    .cell.custom { outline: 3px solid #8b5cf6; }
    .names { display: flex; flex-direction: column; min-width: 42px; font-size: 1.2rem; }
    .names small { font-size: 0.8rem; color: #6b6253; white-space: nowrap; }
    .names small { font-family: 'Noto Music', var(--font); }
    .back { display: block; width: fit-content; margin: 10px auto; }
  `,
})
export class Parents {
  protected readonly store = inject(ProgressStore);
  protected readonly presets = PRESETS;
  protected readonly notes = NOTES;
  protected readonly positions = POSITIONS;
  protected readonly lowIndex = computed(() => positionIndex(this.store.limits().low));
  protected readonly highIndex = computed(() => positionIndex(this.store.limits().high));
  protected readonly isDefaultRange = computed(
    () => this.store.limits().low === 'F2' && this.store.limits().high === 'F4',
  );
  protected readonly settings = this.store.settings;
  protected readonly unlocked = signal(false);
  protected readonly gateWrong = signal(false);
  protected readonly a = 6 + Math.floor(Math.random() * 4);
  protected readonly b = 6 + Math.floor(Math.random() * 4);
  protected readonly hasCustom = computed(() => Object.keys(this.settings().customFingerings).length > 0);

  protected check(value: string): void {
    const ok = Number(value) === this.a * this.b;
    this.unlocked.set(ok);
    this.gateWrong.set(!ok);
  }

  /** z. B. „c · 𝄞 c′“ oder „H/B · 𝄞 h/b“. */
  protected positionLabel(p: Position): string {
    const name = (octaveShift: number) => {
      const natural = fullName({ ...p.pitch, octave: p.pitch.octave + octaveShift });
      if (p.pitch.letter !== 'B') return natural;
      const flat = fullName({ ...p.pitch, octave: p.pitch.octave + octaveShift, accidental: -1 });
      return `${natural}/${flat}`;
    };
    return `${name(0)}  ·  𝄞 ${name(1)}`;
  }

  protected readonly clefs = CLEFS;
  private readonly router = inject(Router);

  protected showWelcome(): void {
    this.set({ onboarded: false });
    void this.router.navigateByUrl('/willkommen');
  }

  protected isClefEnabled(clef: Clef): boolean {
    return this.store.enabledClefs().some((c) => c.id === clef);
  }

  protected set(patch: Partial<Settings>): void {
    this.store.updateSettings(patch);
  }

  protected bassName(n: Note): string {
    return fullName(writtenPitch(n, 'bass'));
  }

  protected trebleName(n: Note): string {
    return fullName(writtenPitch(n, 'treble'));
  }

  protected isCustom(n: Note): boolean {
    return n.id in this.settings().customFingerings;
  }

  protected setFingering(n: Note, fingering: Fingering): void {
    const standard = presetById(this.settings().instrumentId).fingerings[n.id];
    if (fingering === standard) {
      const { [n.id]: _removed, ...rest } = this.settings().customFingerings;
      this.set({ customFingerings: rest });
    } else {
      this.store.setCustomFingering(n.id, fingering);
    }
  }

  protected choosePreset(id: string): void {
    if (this.hasCustom() && !confirm('Eigene Griffe gehen dabei verloren. Fortfahren?')) {
      return;
    }
    this.set({ instrumentId: id, customFingerings: {} });
  }

  protected reset(): void {
    if (confirm('Wirklich alle Sterne und den Fortschritt löschen?')) {
      this.store.resetProgress();
    }
  }
}
