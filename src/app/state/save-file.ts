import { Injectable, inject } from '@angular/core';
import { Profile, ProgressStore } from './progress-store';

/** Ergebnis eines Imports, als Text für die Eltern. */
export type ImportResult = { ok: true; message: string } | { ok: false; message: string };

/** Spielstände als Datei sichern und wieder laden, z. B. für ein anderes Gerät. */
@Injectable({ providedIn: 'root' })
export class SaveFile {
  private readonly store = inject(ProgressStore);

  download(): void {
    const blob = new Blob([this.store.exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `notenfreunde-spielstand-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** Liest die Datei, fragt nach und übernimmt sie. Bei Abbruch kommt undefined zurück. */
  async load(file: File): Promise<ImportResult | undefined> {
    try {
      const plan = this.store.planImport(await file.text());
      const lines = [
        ...plan.replaced.map(
          ({ before, after }) => `• ${describe(after)} ersetzt den bisherigen Stand (${before.totalStars} ⭐)`,
        ),
        ...plan.added.map((p) => `• ${describe(p)} kommt neu dazu`),
      ];
      if (!confirm(`Spielstand laden?\n\n${lines.join('\n')}`)) {
        return undefined;
      }
      plan.apply();
      const count = plan.added.length + plan.replaced.length;
      return { ok: true, message: count === 1 ? 'Ein Kind geladen.' : `${count} Kinder geladen.` };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : 'Die Datei ließ sich nicht lesen.' };
    }
  }
}

function describe(p: Profile): string {
  return `${p.avatar} ${p.settings.playerName || 'Ohne Namen'} (${p.totalStars} ⭐)`;
}
