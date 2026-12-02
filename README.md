# Notenfreunde 🎺

Spielerisch Notenlesen lernen für Kinder ab etwa 6 Jahren – im **Bass-**, **Violin-**, **Tenor-** oder
**Altschlüssel**, mit Notennamen und Griffen für Blechblasinstrumente: Ventilgriffe (Bariton, Tuba,
Trompete) oder Zugpositionen (Posaune).

Beim ersten Aufruf fragt Toni nach dem Namen, dem Instrument und den Notenschlüsseln
(vorausgewählt sind die für das Instrument üblichen).

## Spiele

- **Entdecken** – Linie oder Zwischenraum antippen, Name, Griff und Klang erleben.
- **Wie heißt die Note?** – Notennamen raten; zur Auswahl stehen die sieben Töne der Tonart
  (in B-Dur also C D Es F G A B).
- **Welcher Griff?** – die richtigen Ventile drücken.
- **Profi** – erst den Namen, dann den Griff.
- **Lieder** – bekannte Kinder- und Volkslieder als ganze Notenseite im gewählten Schlüssel (Standard B-Dur,
  umstellbar). Anhören mit mitlaufender Markierung, Notennamen und Griffe einblendbar, Noten antippen,
  oder im Rätsel das ganze Lied Note für Note benennen (bis zu 3 Bonussterne fürs Stickeralbum).
  Auf Handy und Tablet bleibt der Bildschirm an, solange eine Notenseite offen ist (Wake Lock).

Die Stufen 1–4 sind in **B-Dur** (zwei ♭) und erweitern Schritt für Schritt den Notenumfang
(Mitte, hinauf, tief unten, ganz oben). Danach folgen F-Dur, Es-Dur, C-Dur, G-Dur und zuletzt
alle Tonarten gemischt (zusätzlich D-Dur). Unter „Entdecken“ lässt sich jede Tonart frei wählen.

Für jede beim ersten Versuch gelöste Aufgabe gibt es einen Stern, im Profi-Spiel zwei (die auch als
Profi-Sterne zählen). Die nächste Stufe öffnet sich mit 30 Sternen in Stufe 1, 40 in Stufe 2, 50 in
Stufe 3 usw.; davon müssen 10 Profi-Sterne in Stufe 1, 15 in Stufe 2, 20 in Stufe 3 usw. sein.
Noten, bei denen das Kind oft danebenliegt, kommen häufiger dran.

Das Stickeralbum hat 80 Sticker auf vier Seiten (Tierfreunde, Wilde Welt, Musik, Abenteuer). Jeder
Sticker kostet 10 Sterne mehr als der vorige. Die ersten vier gibt es ohne Profi-Sterne, danach braucht
man insgesamt progressiv mehr Profi-Sterne (z. B. 8 für Sticker 10, 40 für Sticker 20, 760 für alle 80).
Ein verdienter Sticker bleibt.

## Für Eltern

Im Bereich „Für Eltern“ (kleine Rechenaufgabe) lassen sich Name, Rundenlänge, Ton, Sprachausgabe,
der Tonumfang (zwischen E und h′/b′ im Bassschlüssel, Standard F bis f′),
die eingeschalteten Notenschlüssel (Standard: Bass und Violin), das Instrument (B-Bariton/-Euphonium/-Tenorhorn/-Waldhorn,
B-Trompete untransponiert, B-, Es- oder C-Tuba, F-Tuba/F-Waldhorn, B-, Es- oder F-Posaune) und einzelne Griffe
bzw. Zugpositionen einstellen.

Die Noten sind untransponiert (Klang = Notation). Bass-, Tenor- und Altschlüssel zeigen dieselbe Tonhöhe,
im Violinschlüssel steht jede Note eine Oktave höher und wird gleich gegriffen; abgespielt wird der Ton
des Instruments (die Trompete klingt eine Oktave höher als das Bariton).

Mehrere Kinder können die App auf einem Gerät nutzen. Jedes hat eigene Sterne, Sticker und
Einstellungen. Über das Bild oben rechts wechselt man das Kind oder legt ein neues an. Im Elternbereich
lassen sich Kinder löschen und alle Spielstände in eine JSON-Datei speichern und daraus wieder laden,
etwa für ein anderes Gerät. Beim Laden werden Kinder mit gleichem Namen ersetzt, die übrigen kommen dazu.

Alles wird nur im `localStorage` des Browsers gespeichert, es gibt keinen Server.

## Entwicklung

```bash
npm install
npm start          # http://localhost:4200
npm run build      # dist/notenfreunde/browser
```

## Veröffentlichen auf GitHub Pages

1. Repository auf GitHub anlegen und den Branch `main` pushen.
2. In den Repository-Einstellungen unter **Settings → Pages → Source** „GitHub Actions“ wählen.
3. Jeder Push auf `main` baut und veröffentlicht die App über `.github/workflows/deploy.yml`
   unter `https://<nutzer>.github.io/<repo>/`.
