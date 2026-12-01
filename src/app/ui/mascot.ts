import { Component, input } from '@angular/core';

export type MascotMood = 'happy' | 'thinking' | 'cheer' | 'oops';

/** Tonis Begrüßung; mit Namen spricht Toni das Kind direkt an. */
export function toniGreeting(childName: string): string {
  const name = childName.trim();
  return name
    ? `Hallo ${name}! Ich bin Toni. Lass uns Noten lernen!`
    : 'Hallo! Ich bin Toni. Lass uns Noten lernen!';
}

/** Toni, das Tuba-Tierchen – begleitet das Kind mit Sprechblase. */
@Component({
  selector: 'app-mascot',
  template: `
    <div class="wrap" [class]="mood()">
      <svg viewBox="0 0 120 120" class="toni" aria-hidden="true">
        <defs>
          <radialGradient id="gold" cx="35%" cy="30%" r="75%">
            <stop offset="0" stop-color="#fff6c2" />
            <stop offset="0.5" stop-color="#ffcc33" />
            <stop offset="1" stop-color="#d48a00" />
          </radialGradient>
        </defs>
        <!-- Schallbecher als Hut -->
        <path d="M36 30 Q60 -4 84 30 Z" fill="url(#gold)" stroke="#b37400" stroke-width="2" />
        <ellipse cx="60" cy="30" rx="27" ry="6" fill="#ffe27a" stroke="#b37400" stroke-width="2" />
        <!-- Körper -->
        <ellipse cx="60" cy="72" rx="40" ry="38" fill="url(#gold)" stroke="#b37400" stroke-width="2.5" />
        <!-- Ventile auf dem Bauch -->
        <circle cx="46" cy="96" r="5" fill="#fff1b8" stroke="#b37400" />
        <circle cx="60" cy="98" r="5" fill="#fff1b8" stroke="#b37400" />
        <circle cx="74" cy="96" r="5" fill="#fff1b8" stroke="#b37400" />
        <!-- Gesicht -->
        <g class="eyes">
          <ellipse cx="46" cy="64" rx="7" ry="9" fill="#fff" />
          <ellipse cx="74" cy="64" rx="7" ry="9" fill="#fff" />
          <circle class="pupil" cx="47" cy="66" r="4" fill="#3b2500" />
          <circle class="pupil" cx="75" cy="66" r="4" fill="#3b2500" />
        </g>
        <ellipse cx="34" cy="80" rx="6" ry="4" fill="#ff9a8a" opacity="0.7" />
        <ellipse cx="86" cy="80" rx="6" ry="4" fill="#ff9a8a" opacity="0.7" />
        @switch (mood()) {
          @case ('oops') { <path d="M50 86 Q60 80 70 86" stroke="#3b2500" stroke-width="3" fill="none" stroke-linecap="round" /> }
          @case ('thinking') { <circle cx="62" cy="85" r="4" fill="#3b2500" /> }
          @default { <path d="M47 82 Q60 96 73 82 Z" fill="#7a2d00" /> }
        }
        <!-- Ärmchen -->
        <path class="arm left" d="M22 70 Q8 62 10 50" stroke="#d48a00" stroke-width="6" fill="none" stroke-linecap="round" />
        <path class="arm right" d="M98 70 Q112 62 110 50" stroke="#d48a00" stroke-width="6" fill="none" stroke-linecap="round" />
      </svg>
      @if (text()) {
        <div class="bubble">{{ text() }}</div>
      }
    </div>
  `,
  styles: `
    .wrap { display: flex; align-items: center; gap: 12px; }
    .toni { width: var(--mascot-size, 96px); flex: none; overflow: visible; animation: idle 2.6s ease-in-out infinite; }
    .bubble { position: relative; background: #fff; border-radius: 22px; padding: 12px 18px;
      font-size: 1.25rem; font-weight: 600; box-shadow: 0 4px 0 rgba(0,0,0,0.08); max-width: 22ch; }
    .bubble::before { content: ''; position: absolute; left: -12px; top: 50%; translate: 0 -50%;
      border: 10px solid transparent; border-right: 14px solid #fff; border-left: 0; }
    .cheer .toni { animation: jump 0.6s ease 2; }
    .oops .toni { animation: shake 0.45s ease; }
    .thinking .pupil { translate: 2px -3px; }
    .arm { transform-box: fill-box; }
    .left { transform-origin: 100% 100%; }
    .right { transform-origin: 0% 100%; }
    .cheer .left { animation: waveL 0.3s ease-in-out 4 alternate; }
    .cheer .right { animation: waveR 0.3s ease-in-out 4 alternate; }
    @media (max-width: 600px) {
      .toni { width: min(var(--mascot-size, 96px), 64px); }
      .bubble { font-size: 1rem; padding: 8px 12px; border-radius: 16px; }
    }
    @keyframes idle { 50% { transform: translateY(-4px) rotate(-2deg); } }
    @keyframes jump { 40% { transform: translateY(-22px) scale(1.06); } }
    @keyframes shake { 25% { transform: rotate(-8deg); } 75% { transform: rotate(8deg); } }
    @keyframes waveL { to { transform: rotate(-30deg); } }
    @keyframes waveR { to { transform: rotate(30deg); } }
  `,
})
export class Mascot {
  readonly mood = input<MascotMood>('happy');
  readonly text = input('');
}
