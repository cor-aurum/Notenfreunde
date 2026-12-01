import { Component, Injectable, inject, signal } from '@angular/core';

interface Particle {
  id: number;
  symbol: string;
  left: number;
  dx: number;
  delay: number;
  rotate: number;
  size: number;
}

const SYMBOLS = ['⭐', '🎵', '🎶', '✨', '🌟', '🎺', '💛', '🎉'];

/** Lässt von überall aus Konfetti regnen. */
@Injectable({ providedIn: 'root' })
export class ConfettiService {
  readonly particles = signal<Particle[]>([]);
  private nextId = 0;

  burst(count = 26): void {
    const fresh = Array.from({ length: count }, () => ({
      id: this.nextId++,
      symbol: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
      left: 10 + Math.random() * 80,
      dx: (Math.random() - 0.5) * 240,
      delay: Math.random() * 0.25,
      rotate: (Math.random() - 0.5) * 720,
      size: 22 + Math.random() * 22,
    }));
    this.particles.update((p) => [...p, ...fresh]);
    const ids = new Set(fresh.map((p) => p.id));
    setTimeout(() => this.particles.update((p) => p.filter((x) => !ids.has(x.id))), 2200);
  }
}

@Component({
  selector: 'app-confetti',
  template: `
    @for (p of confetti.particles(); track p.id) {
      <span
        class="p"
        [style.left.%]="p.left"
        [style.font-size.px]="p.size"
        [style.animation-delay.s]="p.delay"
        [style.--dx]="p.dx + 'px'"
        [style.--rot]="p.rotate + 'deg'"
        >{{ p.symbol }}</span
      >
    }
  `,
  styles: `
    :host { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 50; }
    .p { position: absolute; bottom: -40px; animation: fly 1.9s cubic-bezier(0.2, 0.7, 0.4, 1) forwards; }
    @keyframes fly {
      0% { transform: translate(0, 0) rotate(0); opacity: 1; }
      55% { transform: translate(calc(var(--dx) * 0.6), -70vh) rotate(calc(var(--rot) * 0.6)); opacity: 1; }
      100% { transform: translate(var(--dx), -40vh) rotate(var(--rot)); opacity: 0; }
    }
  `,
})
export class Confetti {
  protected readonly confetti = inject(ConfettiService);
}
