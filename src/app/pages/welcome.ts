import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Speech } from '../audio/speech';
import { CLEFS, Clef } from '../music/clefs';
import { InstrumentPreset, PRESETS, presetById } from '../music/fingerings';
import { AVATARS, ProgressStore } from '../state/progress-store';
import { SaveFile } from '../state/save-file';
import { ConfettiService } from '../ui/confetti';
import { Mascot, toniGreeting } from '../ui/mascot';

type Step = 'name' | 'instrument' | 'clefs';
const STEPS: Step[] = ['name', 'instrument', 'clefs'];

/** Ersteinrichtung für Eltern: Name des Kindes, Instrument und Notenschlüssel. */
@Component({
  selector: 'app-welcome',
  imports: [Mascot],
  template: `
    <div class="dots" aria-hidden="true">
      @for (s of steps; track s; let i = $index) {
        <span class="dot" [class.done]="i < stepIndex()" [class.current]="i === stepIndex()"></span>
      }
    </div>

    <header class="intro">
      <app-mascot mood="happy" style="--mascot-size: 90px" />
      <div>
        <h1>{{ question() }}</h1>
        <p>{{ explanation() }}</p>
      </div>
    </header>

    <section class="card">
      @switch (step()) {
        @case ('name') {
          <input
            class="name"
            type="text"
            placeholder="Vorname des Kindes"
            autocomplete="off"
            [value]="name()"
            (input)="name.set($any($event.target).value)"
            (keydown.enter)="next()"
          />
          <div class="avatars" role="radiogroup" aria-label="Bild für das Kind">
            @for (a of avatars; track a) {
              <button type="button" class="avatar" role="radio" [attr.aria-checked]="avatar() === a" [class.on]="avatar() === a" (click)="avatar.set(a)">{{ a }}</button>
            }
          </div>
          @if (isFirstProfile()) {
            <p class="hint">
              Schon einen Spielstand von einem anderen Gerät?
              <label class="link">Spielstand laden<input type="file" accept="application/json,.json" (change)="load($event)" hidden /></label>
            </p>
            @if (loadError()) {
              <p class="hint error">{{ loadError() }}</p>
            }
          }
        }
        @case ('instrument') {
          <div class="choices">
            @for (p of presets; track p.id) {
              <button type="button" class="choice" [class.on]="instrumentId() === p.id" (click)="chooseInstrument(p)">
                <span class="icon" [class.slide]="p.kind === 'slide'">
                  @if (p.kind === 'slide') {
                    <i></i>
                  } @else {
                    <i></i><i></i><i></i>
                  }
                </span>
                <span class="label">{{ p.name }}</span>
                <small>{{ p.kind === 'slide' ? 'mit Zug' : 'mit 3 Ventilen' }}</small>
              </button>
            }
          </div>
        }
        @case ('clefs') {
          <div class="choices clefs">
            @for (c of clefs; track c.id) {
              <button type="button" class="choice" [class.on]="chosenClefs().includes(c.id)" (click)="toggleClef(c.id)">
                <span class="glyph">{{ c.glyph }}</span>
                <span class="label">{{ c.name }}</span>
                @if (usualClefs().includes(c.id)) {
                  <small>üblich für dieses Instrument</small>
                }
              </button>
            }
          </div>
          <p class="hint">Einer oder mehrere. Alles lässt sich später unter „Für Eltern“ ändern.</p>
        }
      }
    </section>

    <div class="actions">
      @if (stepIndex() === 0 && canCancel()) {
        <button type="button" class="btn" (click)="cancel()">Abbrechen</button>
      }
      @if (stepIndex() > 0) {
        <button type="button" class="btn" (click)="back()">⬅ Zurück</button>
      }
      @if (step() === 'clefs') {
        <button type="button" class="btn primary" [disabled]="chosenClefs().length === 0" (click)="finish()">
          Fertig – los geht's! 🎺
        </button>
      } @else {
        <button type="button" class="btn primary" (click)="next()">
          {{ step() === 'name' && !name().trim() ? 'Überspringen' : 'Weiter ➡' }}
        </button>
      }
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .dots { display: flex; gap: 8px; margin-top: 4px; }
    .dot { width: 14px; height: 14px; border-radius: 50%; background: #fff; box-shadow: inset 0 0 0 3px #e5dcc5; }
    .dot.done { background: #ffd34d; box-shadow: none; }
    .dot.current { background: #3a86ff; box-shadow: none; transform: scale(1.2); }
    .intro { display: flex; align-items: center; gap: 14px; width: 100%; max-width: 760px; }
    .intro h1 { font-size: 1.5rem; margin: 0 0 4px; }
    .intro p { margin: 0; color: #5b5346; line-height: 1.35; }
    .card { width: 100%; max-width: 760px; }
    .name { width: 100%; font: 600 1.8rem var(--font); text-align: center; padding: 14px; border-radius: 18px;
      border: 3px solid #ffd34d; outline: none; background: #fffbea; }
    .name:focus { border-color: #3a86ff; }
    .choices { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; }
    .choice { all: unset; box-sizing: border-box; cursor: pointer; border-radius: 20px; padding: 12px 8px;
      background: #f7f3e8; border: 4px solid transparent; display: flex; flex-direction: column; align-items: center;
      gap: 4px; text-align: center; transition: transform 0.12s; }
    .choice:hover { transform: translateY(-2px); }
    .choice.on { border-color: #ffb703; background: #fff4cc; }
    .choice:focus-visible { outline: 3px solid #3a86ff; }
    .label { font-weight: 600; font-size: 1.05rem; line-height: 1.2; }
    small { color: #6b6253; font-size: 0.85rem; }
    .icon { display: flex; gap: 6px; height: 28px; align-items: center; }
    .icon i { width: 20px; height: 20px; border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #fffbe8, #ffd34d 60%, #d79b00); box-shadow: 0 3px 0 #a87400; }
    .icon.slide i { width: 70px; height: 12px; border-radius: 6px;
      background: linear-gradient(180deg, #fff1b8, #ffcc33 50%, #c88f00); }
    .glyph { font-family: 'Noto Music', serif; font-size: 2.6rem; line-height: 1.3; }
    .avatars { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 12px; }
    .avatar { all: unset; cursor: pointer; font-size: 2rem; width: 52px; height: 52px; display: grid; place-items: center;
      border-radius: 50%; background: #f7f3e8; border: 3px solid transparent; }
    .avatar.on { border-color: #ffb703; background: #fff4cc; transform: scale(1.1); }
    .avatar:focus-visible { outline: 3px solid #3a86ff; }
    .link { color: #3a86ff; text-decoration: underline; cursor: pointer; font-weight: 600; }
    .error { color: var(--bad); }
    .hint { color: #6b6253; margin: 12px 0 0; text-align: center; }
    .actions { display: flex; gap: 12px; }
    .actions .btn { font-size: 1.25rem; padding: 12px 26px; }
    @media (max-width: 600px) {
      :host { gap: 10px; }
      .choices { grid-template-columns: 1fr 1fr; gap: 8px; }
      .choice { padding: 8px 4px; border-width: 3px; }
      .label { font-size: 0.92rem; }
      small { font-size: 0.75rem; }
      .glyph { font-size: 2rem; }
      .name { font-size: 1.4rem; padding: 10px; }
      .avatars { gap: 4px; margin-top: 8px; }
      .avatar { font-size: 1.5rem; width: 40px; height: 40px; }
      .intro { gap: 8px; }
      .intro h1 { font-size: 1.15rem; }
      .intro p { font-size: 0.9rem; }
    }
  `,
})
export class Welcome {
  private readonly store = inject(ProgressStore);
  private readonly router = inject(Router);
  private readonly confetti = inject(ConfettiService);
  private readonly speech = inject(Speech);
  private readonly saveFile = inject(SaveFile);

  protected readonly steps = STEPS;
  protected readonly presets = PRESETS;
  protected readonly clefs = CLEFS;
  protected readonly avatars = AVATARS;

  protected readonly stepIndex = signal(0);
  protected readonly step = computed(() => STEPS[this.stepIndex()]);
  protected readonly name = signal(this.store.settings().playerName);
  protected readonly avatar = signal(this.store.activeProfile().avatar);
  protected readonly loadError = signal('');
  protected readonly canCancel = this.store.welcomeCancelable;
  protected readonly isFirstProfile = computed(() => this.store.profiles().length === 1);
  protected readonly instrumentId = signal(this.store.settings().instrumentId);
  protected readonly chosenClefs = signal<Clef[]>(this.store.enabledClefs().map((c) => c.id));
  protected readonly usualClefs = computed(() => presetById(this.instrumentId()).usualClefs);

  protected readonly question = computed(() => {
    switch (this.step()) {
      case 'name':
        return this.store.welcomeForNewProfile() ? 'Ein weiteres Kind' : 'Willkommen bei Notenfreunde!';
      case 'instrument':
        return `Welches Instrument spielt ${this.childName()}?`;
      case 'clefs':
        return `Welche Notenschlüssel soll ${this.childName()} lernen?`;
    }
  });

  protected readonly explanation = computed(() => {
    switch (this.step()) {
      case 'name':
        return (
          'Hier lernt Ihr Kind spielerisch Notennamen und Griffe. Richten Sie die App bitte kurz ein. ' +
          'Wie heißt Ihr Kind? Toni, das Maskottchen, spricht es dann mit Namen an. ' +
          'Das Bild darunter zeigt, wer gerade spielt.'
        );
      case 'instrument':
        return 'Danach richten sich die Griffe bzw. Zugpositionen im Spiel und der Klang der Töne.';
      case 'clefs':
        return 'Ihr Kind kann später zwischen den gewählten Schlüsseln wechseln. Fortschritt und Sterne zählen je Schlüssel.';
    }
  });

  private readonly childName = computed(() => this.name().trim() || 'Ihr Kind');

  protected chooseInstrument(preset: InstrumentPreset): void {
    this.instrumentId.set(preset.id);
    // Die üblichen Schlüssel des Instruments als Vorschlag übernehmen.
    this.chosenClefs.set([...preset.usualClefs]);
  }

  protected toggleClef(clef: Clef): void {
    this.chosenClefs.update((list) => (list.includes(clef) ? list.filter((c) => c !== clef) : [...list, clef]));
  }

  protected next(): void {
    this.stepIndex.update((i) => Math.min(i + 1, STEPS.length - 1));
  }

  protected back(): void {
    this.stepIndex.update((i) => Math.max(i - 1, 0));
  }

  protected finish(): void {
    const clefs = CLEFS.map((c) => c.id).filter((id) => this.chosenClefs().includes(id));
    const instrumentChanged = this.instrumentId() !== this.store.settings().instrumentId;
    this.store.updateSettings({
      playerName: this.name().trim(),
      instrumentId: this.instrumentId(),
      ...(instrumentChanged ? { customFingerings: {} } : {}),
      enabledClefs: clefs,
      onboarded: true,
    });
    this.store.setAvatar(this.avatar());
    this.store.setClef(clefs[0]);
    this.confetti.burst(40);
    // Ab hier spricht Toni wieder das Kind an.
    this.speech.say(toniGreeting(this.store.settings().playerName));
    void this.router.navigateByUrl('/');
  }

  protected cancel(): void {
    this.store.cancelWelcome();
    void this.router.navigateByUrl('/');
  }

  protected async load(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const result = await this.saveFile.load(file);
    if (!result) return;
    if (!result.ok) {
      this.loadError.set(result.message);
      return;
    }
    this.confetti.burst(40);
    if (this.store.settings().onboarded) {
      this.speech.say(toniGreeting(this.store.settings().playerName));
      void this.router.navigateByUrl(this.store.profiles().length > 1 ? '/spieler' : '/');
    }
  }
}
