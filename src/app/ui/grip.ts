import { Component, computed, inject, input, output } from '@angular/core';
import { Fingering } from '../music/fingerings';
import { ProgressStore } from '../state/progress-store';
import { Slide } from './slide';
import { Valves } from './valves';

/** Zeigt den Griff passend zum gewählten Instrument: Ventile oder Posaunenzug. */
@Component({
  selector: 'app-grip',
  imports: [Slide, Valves],
  template: `
    @if (kind() === 'slide') {
      <app-slide
        [value]="value()"
        [interactive]="interactive()"
        [size]="size()"
        [hint]="hint()"
        (valueChange)="valueChange.emit($event)"
      />
    } @else {
      <app-valves
        [value]="value()"
        [interactive]="interactive()"
        [size]="size()"
        [hint]="hint()"
        (valueChange)="valueChange.emit($event)"
      />
    }
  `,
  styles: `:host { display: flex; justify-content: center; }`,
})
export class Grip {
  readonly value = input<Fingering>('');
  readonly interactive = input(false);
  readonly size = input<'normal' | 'small'>('normal');
  readonly hint = input<Fingering>('');
  readonly valueChange = output<Fingering>();

  private readonly store = inject(ProgressStore);
  protected readonly kind = computed(() => this.store.instrument().kind);
}
