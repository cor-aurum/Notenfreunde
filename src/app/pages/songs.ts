import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SONGS } from '../music/songs';
import { Mascot } from '../ui/mascot';

@Component({
  selector: 'app-songs',
  imports: [RouterLink, Mascot],
  template: `
    <app-mascot text="Such dir ein Lied aus!" />
    <div class="list">
      @for (s of songs; track s.id) {
        <a class="song" [routerLink]="['/lieder', s.id]">
          <span class="emoji">{{ s.emoji }}</span>
          <span class="title">{{ s.title }}</span>
        </a>
      }
    </div>
    <a routerLink="/" class="btn back">⬅ Zurück</a>
  `,
  styles: `
    app-mascot { display: block; margin-bottom: 12px; }
    .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .song { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 20px; background: #fff;
      text-decoration: none; color: inherit; box-shadow: 0 5px 0 #e5dcc5; transition: transform 0.12s; }
    .song:hover { transform: translateY(-2px); }
    .emoji { font-size: 2.4rem; }
    .title { font-weight: 600; font-size: 1.15rem; }
    .back { display: block; width: fit-content; margin: 0 auto; }
    @media (max-width: 600px) {
      .list { grid-template-columns: 1fr 1fr; gap: 8px; }
      .song { flex-direction: column; text-align: center; gap: 2px; padding: 10px 6px; }
      .emoji { font-size: 2rem; }
      .title { font-size: 0.95rem; }
    }
  `,
})
export class Songs {
  protected readonly songs = SONGS;
}
