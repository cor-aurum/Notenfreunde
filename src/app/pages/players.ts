import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Speech } from '../audio/speech';
import { Profile, ProgressStore } from '../state/progress-store';
import { Mascot, toniGreeting } from '../ui/mascot';

/** Auswahl, welches Kind gerade spielt. */
@Component({
  selector: 'app-players',
  imports: [RouterLink, Mascot],
  template: `
    <app-mascot text="Wer spielt jetzt?" />
    <div class="list">
      @for (p of store.profiles(); track p.id) {
        <button type="button" class="player" [class.on]="p.id === store.activeProfile().id" (click)="choose(p)">
          <span class="avatar">{{ p.avatar }}</span>
          <span class="name">{{ p.settings.playerName || 'Ohne Namen' }}</span>
          <small>⭐ {{ p.totalStars }} · 📒 {{ p.earnedStickers }}</small>
        </button>
      }
      <button type="button" class="player add" (click)="add()">
        <span class="avatar">＋</span>
        <span class="name">Neues Kind</span>
        <small>Eltern richten ein</small>
      </button>
    </div>
    <a routerLink="/" class="btn back">⬅ Zurück</a>
  `,
  styles: `
    app-mascot { display: block; margin-bottom: 12px; }
    .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .player { all: unset; box-sizing: border-box; cursor: pointer; display: flex; flex-direction: column; align-items: center;
      gap: 2px; padding: 14px 8px; border-radius: 22px; background: #fff; border: 4px solid transparent;
      box-shadow: 0 5px 0 #e5dcc5; transition: transform 0.12s; text-align: center; min-width: 0; }
    .player:hover { transform: translateY(-2px); }
    .player:focus-visible { outline: 3px solid #3a86ff; }
    .player.on { border-color: #ffb703; background: #fff4cc; }
    .player.add { background: #fff8; border: 3px dashed #c9b98a; box-shadow: none; }
    .avatar { font-size: 3rem; line-height: 1.2; }
    .add .avatar { color: #c9b98a; font-weight: 700; }
    .name { font-weight: 700; font-size: 1.2rem; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    small { color: #6b6253; }
    .back { display: block; width: fit-content; margin: 0 auto; }
    @media (max-width: 600px) {
      .list { grid-template-columns: 1fr 1fr; gap: 8px; }
      .player { padding: 8px 4px; border-width: 3px; }
      .avatar { font-size: 2.3rem; }
      .name { font-size: 1rem; }
      small { font-size: 0.8rem; }
    }
  `,
})
export class Players {
  protected readonly store = inject(ProgressStore);
  private readonly router = inject(Router);
  private readonly speech = inject(Speech);

  protected choose(profile: Profile): void {
    this.store.switchProfile(profile.id);
    this.speech.say(toniGreeting(profile.settings.playerName));
    void this.router.navigateByUrl('/');
  }

  protected add(): void {
    this.store.addProfile();
    void this.router.navigateByUrl('/willkommen');
  }
}
