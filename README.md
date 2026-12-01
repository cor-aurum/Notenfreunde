# Notenfreunde 🎺

Spielerisch Notenlesen lernen für Kinder ab etwa 6 Jahren – im **Bassschlüssel** (F bis f′) oder
im **Violinschlüssel** (f bis f″), mit Notennamen und Griffen für Blechblasinstrumente mit drei Ventilen.

## Spiele

- **Entdecken** – Linie oder Zwischenraum antippen, Name, Griff und Klang erleben.
- **Wie heißt die Note?** – Notennamen raten (C D E F G A H, ab Stufe 5 mit Vorzeichen).
- **Welcher Griff?** – die richtigen Ventile drücken.
- **Profi** – erst den Namen, dann den Griff.

Für jede beim ersten Versuch gelöste Aufgabe gibt es einen Stern, im Profi-Spiel zwei. Für je
10 Sterne gibt es einen Sticker. Die nächste Stufe öffnet sich mit 30 Sternen in Stufe 1, 40 in
Stufe 2, 50 in Stufe 3 und 60 in Stufe 4; davon müssen jeweils mindestens 10 Profi-Sterne sein. Noten, bei denen das Kind oft danebenliegt,
kommen häufiger dran.

## Für Eltern

Im Bereich „Für Eltern“ (kleine Rechenaufgabe) lassen sich Name, Rundenlänge, Ton, Sprachausgabe,
das Instrument (Bariton/Euphonium/Tenorhorn in B, Tuba in B, Es oder C) und einzelne Griffe einstellen.

Die Noten sind untransponiert (Klang = Notation). Im Violinschlüssel steht jede Note eine Oktave höher
als im Bassschlüssel und wird gleich gegriffen; abgespielt wird der Ton des Instruments.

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
