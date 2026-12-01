import { Component, ElementRef, afterNextRender, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Speech } from '../audio/speech';
import { clefInfo } from '../music/clefs';
import { keyById } from '../music/keys';
import { Clef, LEVELS, Level, positionName } from '../music/notes';
import { ProgressStore } from '../state/progress-store';
import { Mascot, toniGreeting } from '../ui/mascot';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Mascot],
  template: `
    <section class="hello">
      <app-mascot [text]="greeting()" style="--mascot-size: 110px" (click)="speech.say(greeting())" />
    </section>

    @if (store.enabledClefs().length > 1) {
    <section class="card">
      <h2>Welcher Schlüssel?</h2>
      <div class="clefs" [class.many]="store.enabledClefs().length > 2"
        [style.grid-template-columns]="'repeat(' + Math.min(store.enabledClefs().length, 4) + ', 1fr)'">
        @for (c of store.enabledClefs(); track c.id) {
          <button type="button" class="clef" [class.active]="store.clef() === c.id" (click)="chooseClef(c.id)">
            <span class="glyph">{{ c.glyph }}</span>
            <span class="label">
              <span>{{ c.name }}</span>
              <small>{{ rangeLabel(c.id) }}</small>
            </span>
          </button>
        }
      </div>
    </section>
    }

    <section class="card">
      <h2>Deine Stufe</h2>
      <div class="levels">
        @for (l of levels; track l.number) {
          <button
            type="button"
            class="level"
            [class.active]="store.level() === l.number"
            [disabled]="!store.isUnlocked(l.number)"
            (click)="store.setLevel(l.number)"
          >
            <span class="emoji">{{ store.isUnlocked(l.number) ? l.emoji : '🔒' }}</span>
            <span class="nr">{{ l.number }}</span>
            <span class="title">{{ l.title }}</span>
            <span class="key">{{ keyLabel(l) }}</span>
            @if (store.isUnlocked(l.number) && l.number < levels.length) {
              @let p = store.levelProgress(l.number);
              <span class="meter" title="Sterne"><span [style.width.%]="percent(p.stars, p.starsNeeded)"></span></span>
              <span class="meter pro" title="Profi-Sterne"><span [style.width.%]="percent(p.proStars, p.proStarsNeeded)"></span></span>
            }
          </button>
        }
      </div>
      <p class="hint">{{ nextLevelHint() }}</p>
    </section>

    <section class="games">
      <a routerLink="/entdecken" class="game explore"><span>🔍</span>Entdecken</a>
      <a routerLink="/spiel/name" class="game name"><span>🔤</span>Wie heißt die Note?</a>
      <a routerLink="/spiel/griff" class="game grip"><span>🎺</span>Welcher Griff?</a>
      <a routerLink="/lieder" class="game songs"><span>🎵</span>Lieder</a>
      <a routerLink="/spiel/profi" class="game pro">
        <b class="double">⭐ ×2</b><span>🏆</span>Profi: Name + Griff
      </a>
    </section>

    <section class="bottom">
      <a routerLink="/sticker" class="btn">📒 Stickeralbum</a>
      <a routerLink="/eltern" class="btn subtle">⚙️ Für Eltern</a>
    </section>
  `,
  styles: `
    .hello { display: flex; justify-content: center; margin: 8px 0 16px; cursor: pointer; }
    h2 { margin: 0 0 12px; font-size: 1.3rem; }
    .clefs { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .clef { all: unset; box-sizing: border-box; min-width: 0; cursor: pointer; border-radius: 20px; padding: 10px; background: #f7f3e8; text-align: center;
      display: flex; flex-direction: column; align-items: center; font-weight: 600; font-size: 1.15rem;
      border: 4px solid transparent; transition: transform 0.15s; }
    .clef small { font-weight: 400; color: #6b6253; }
    .clef .glyph { font-family: 'Noto Music', serif; display: block; font-size: 3.6rem; line-height: 1; height: 6.2rem; padding-top: 0.8rem; }
    .clef.active { border-color: #ffb703; background: #fff4cc; transform: scale(1.03); }
    .levels { display: grid; grid-template-columns: repeat(9, 1fr); gap: 8px; }
    .level { all: unset; box-sizing: border-box; min-width: 0; cursor: pointer; border-radius: 18px; padding: 10px 4px; background: #eef6ff; text-align: center;
      display: flex; flex-direction: column; align-items: center; gap: 2px; border: 4px solid transparent; }
    .level:disabled { cursor: not-allowed; opacity: 0.55; filter: grayscale(0.7); }
    .level.active { border-color: #3a86ff; background: #dbeafe; }
    .level .emoji { font-size: 2rem; }
    .level .nr { font-weight: 700; font-size: 1.3rem; }
    .level .title { font-size: 0.8rem; line-height: 1.1; }
    .level .key { font-size: 0.75rem; color: #1d4ed8; font-weight: 600; }
    .meter { width: 80%; height: 8px; border-radius: 4px; background: #fff; overflow: hidden; margin-top: 4px; }
    .meter span { display: block; height: 100%; background: #ffb703; }
    .meter.pro span { background: #9333ea; }
    .hint { font-size: 1.05rem; color: #4b4338; margin: 12px 0 0; }
    .games { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 14px; margin: 20px 0; }
    .game { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 22px 12px; border-radius: 26px;
      text-decoration: none; color: #fff; font-size: 1.35rem; font-weight: 700; text-align: center;
      box-shadow: 0 7px 0 rgba(0,0,0,0.18); transition: transform 0.12s; }
    .game span { font-size: 3rem; }
    .game:hover { transform: translateY(-3px) rotate(-1deg); }
    .game:active { transform: translateY(4px); box-shadow: 0 3px 0 rgba(0,0,0,0.18); }
    .explore { background: linear-gradient(135deg, #34d399, #059669); }
    .name { background: linear-gradient(135deg, #60a5fa, #2563eb); }
    .grip { background: linear-gradient(135deg, #fbbf24, #f97316); }
    .songs { background: linear-gradient(135deg, #2dd4bf, #0e7490); }
    .pro { position: relative; background: linear-gradient(135deg, #f472b6, #9333ea); }
    .double { position: absolute; top: -10px; right: -6px; background: #ffd34d; color: #6b2fa0; font-size: 1.05rem;
      padding: 4px 10px; border-radius: 999px; box-shadow: 0 3px 0 #d79b00; transform: rotate(8deg);
      animation: wiggle 1.8s ease-in-out infinite; }
    @keyframes wiggle { 50% { transform: rotate(-6deg) scale(1.1); } }
    .bottom { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; }
    @media (max-width: 600px) {
      .hello { margin: 0 0 8px; }
      h2 { font-size: 1.05rem; margin-bottom: 8px; }
      .clefs { gap: 8px; }
      .clefs.many { grid-template-columns: 1fr 1fr !important; }
      .clef { flex-direction: row; justify-content: center; gap: 4px; padding: 6px 4px; font-size: 0.92rem; text-align: left; }
      .clef.active { transform: none; }
      .clef .glyph { flex: none; font-size: 1.9rem; height: 2.6rem; padding-top: 0.2rem; }
      .clef .label { display: flex; flex-direction: column; min-width: 0; hyphens: auto; }
      .clef small { font-size: 0.8rem; }
      @media (max-width: 350px) {
        .clef { flex-direction: column; text-align: center; gap: 0; }
        .clef .glyph { height: 3.1rem; padding-top: 0.1rem; }
      }
      .levels { display: flex; gap: 5px; overflow-x: auto; padding-bottom: 4px; scroll-snap-type: x proximity; }
      .level { flex: 0 0 64px; padding: 5px 2px; border-width: 3px; border-radius: 14px; scroll-snap-align: center; }
      .level .key { font-size: 0.62rem; }
      .level .emoji { font-size: 1.15rem; line-height: 1.2; }
      .level .nr { font-size: 1rem; }
      .level .title { font-size: 0.65rem; line-height: 1.1; }
      .meter { height: 5px; margin-top: 2px; }
      .hint { font-size: 0.9rem; margin-top: 6px; }
      .games { grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0; }
      .game { padding: 7px 6px; font-size: 1rem; border-radius: 18px; gap: 0; }
      .game span { font-size: 1.7rem; }
      .game.pro { grid-column: span 2; flex-direction: row; justify-content: center; gap: 10px; padding: 8px 6px; }
      .game.pro span { font-size: 1.4rem; }
      .bottom .btn { padding: 6px 14px; font-size: 0.95rem; }
      .double { font-size: 0.85rem; padding: 2px 8px; }
      .bottom { gap: 8px; }
    }
  `,
})
export class Home {
  protected readonly store = inject(ProgressStore);
  protected readonly speech = inject(Speech);
  protected readonly levels = LEVELS;

  constructor() {
    // Am Handy ist die Stufenleiste waagrecht scrollbar: die aktive Stufe sichtbar machen.
    const host = inject(ElementRef<HTMLElement>);
    afterNextRender(() =>
      host.nativeElement.querySelector('.level.active')?.scrollIntoView({ block: 'nearest', inline: 'center' }),
    );
  }

  /** Tonumfang in der Tonart der aktuellen Stufe, z. B. „F bis f'“. */
  protected rangeLabel(clef: Clef): string {
    const { low, high } = this.store.limits();
    const key = this.store.levelKeys()[0];
    return `${positionName(low, clef, key)} bis ${positionName(high, clef, key)}`;
  }

  protected keyLabel(level: Level): string {
    return level.keyIds.length > 1 ? 'gemischt' : keyById(level.keyIds[0]).name;
  }
  protected readonly Math = Math;

  protected readonly greeting = computed(() => toniGreeting(this.store.settings().playerName));

  protected chooseClef(clef: Clef): void {
    this.store.setClef(clef);
    this.speech.say(clefInfo(clef).name);
  }

  protected readonly nextLevelHint = computed(() => {
    const level = this.store.level();
    if (level >= LEVELS.length) {
      return 'Du bist auf der höchsten Stufe – super!';
    }
    if (this.store.isUnlocked(level + 1)) {
      return `Stufe ${level + 1} ist offen – tippe sie an!`;
    }
    const p = this.store.levelProgress(level);
    const missing = [
      p.starsMissing > 0 ? `${p.starsMissing} Sterne ⭐` : '',
      p.proStarsMissing > 0 ? `${p.proStarsMissing} Profi-Sterne 🏆` : '',
    ].filter(Boolean);
    return (
      `Für Stufe ${level + 1} brauchst du noch ${missing.join(' und ')}. ` +
      `Profi-Sterne gibt es im Profi-Spiel, dort zählt jeder Stern doppelt.`
    );
  });

  protected percent(value: number, needed: number): number {
    return Math.min(100, (value / needed) * 100);
  }
}
