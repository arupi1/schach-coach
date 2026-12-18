# Schach-Coach

Deine Chess.com-Partien auf dem Handy: Beim Öffnen holt die App deine neuen Partien automatisch. Stockfish sucht deine Fehler, und im Fehler-Training übst du genau diese Stellungen nochmals.
Mit Firebase siehst du auf Handy und PC dieselben Partien, Analysen und denselben Trainingsfortschritt.

## 1. Firebase einrichten (ca. 5 Minuten)

Du kannst dein Firebase-Projekt von der Padel-Liga weiterverwenden oder ein neues anlegen.

1. **Google-Anmeldung einschalten:** Firebase-Konsole → *Authentication* → *Sign-in method* → *Google* → aktivieren → speichern.
2. **GitHub-Adresse freigeben:** *Authentication* → *Settings* → *Authorized domains* → *Add domain* → `DEINNAME.github.io` (ohne https und ohne /schach-coach).
3. **Datenbank-Regeln ergänzen:** *Firestore Database* → *Rules*.
   Füge den Block aus `firestore.rules` **zusätzlich** in deine bestehenden Regeln ein, also innerhalb von `match /databases/{database}/documents { … }`:
   ```
   match /schach/{uid}/{document=**} {
     allow read, write: if request.auth != null && request.auth.uid == uid;
   }
   ```
   Wichtig: Wenn du das Padel-Projekt nimmst, ersetze die bestehenden Regeln **nicht**, sonst funktioniert die Padel-Seite nicht mehr. Danach *Publish*.
4. **Konfiguration eintragen:** *Projekteinstellungen* (Zahnrad) → *Deine Apps* → Web-App (die Padel-App geht auch) → *Config*.
   Kopiere die Werte in `firebase-config.js`.

Die Firebase-Web-Konfiguration ist nicht geheim und darf öffentlich auf GitHub stehen. Geschützt sind deine Daten durch die Regeln oben: Nur wer mit deinem Google-Konto angemeldet ist, kann sie lesen oder ändern.

## 2. Auf GitHub Pages stellen

1. Auf GitHub ein neues Repository anlegen, zum Beispiel `schach-coach` (öffentlich).
2. *Add file* → *Upload files* → alle Dateien aus diesem Ordner hineinziehen → *Commit changes*.
3. *Settings* → *Pages* → *Source: Deploy from a branch* → Branch `main`, Ordner `/ (root)` → *Save*.
4. Nach ein bis zwei Minuten läuft die App unter `https://DEINNAME.github.io/schach-coach/`.

## 3. Aufs Handy

Link in Chrome öffnen → Menü (⋮) → *Zum Startbildschirm hinzufügen* bzw. *App installieren*. Danach öffnet sie sich wie eine normale App.

Beim ersten Start:
1. Chess.com-Namen eintragen → *Aktualisieren*. Die App lädt alle Monate, beim ersten Mal kann das etwas dauern.
2. *Mit Google anmelden* (einmal pro Gerät).
3. Unten bei *Stockfish-Analyse* die neuesten Partien analysieren lassen. Danach füllen sich das Fehler-Training und «Deine Baustellen».

Später holt die App beim Öffnen automatisch neue Partien. Mit *Aktualisieren* geht es jederzeit auch von Hand.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | die App |
| `firebase-config.js` | deine Firebase-Werte (ausfüllen) |
| `firestore.rules` | Datenbank-Regeln (Block in Firebase ergänzen) |
| `chess.js` | Schachregeln (BSD-Lizenz) |
| `stockfish.wasm.js`, `stockfish.wasm`, `stockfish.js` | Stockfish 10 von Niklas Fiekas (GPL-3.0, siehe `STOCKFISH-LICENSE.txt`) |
| `manifest.webmanifest`, `icon-*.png` | App-Symbol für den Startbildschirm |

Kosten: Der kostenlose Firebase-Plan (Spark) reicht locker. Die App lädt bei jedem Start nur Partien, die sich seit dem letzten Mal geändert haben.
