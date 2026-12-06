# Redline Performance Center – Download-Website

Öffentliche Download-Seite für die Windows-App. Gehostet auf **Vercel**, die Installer liegen als **GitHub Releases** in diesem Repository.

```
Besucher ──► Vercel (index.html + /api/releases)  ──►  GitHub Releases API
                     │
                     └─ Download-Button ──► github.com/.../releases/download/v1.2.0/Setup.exe
```

Warum GitHub Releases? Die Installer sind über 100 MB groß. In ein normales Git-Repository passen sie nicht (Limit 100 MB pro Datei), und Vercel kann keine Uploads speichern. Releases nehmen Dateien bis 2 GB auf, kostenlos.

## Inhalt

| Datei | Zweck |
|---|---|
| `index.html`, `assets/` | Die Seite (Design wie die bisherige Download-Seite des Redline-Servers) |
| `chatbot.html` | Reiter **Chat Bot** (`/chatbot`): eigener Download für den Chat Bot |
| `assets/app.js` | Lädt die Versionsliste und füllt Button + Changelog |
| `api/releases.js` | `GET /api/releases`: liest die GitHub Releases, 2 Min. im Vercel-CDN gecacht |
| `api/latest.js` | `GET /download/latest`: leitet immer auf den neuesten Installer weiter |
| `api/_github.js` | Gemeinsame Logik + **Repository-Einstellung** (`GITHUB_REPO`) |
| `vercel.json` | Weiterleitungen, Cache- und Sicherheits-Header |
| `dev/server.mjs` | Lokale Vorschau ohne Vercel (wird nicht deployt) |

## Einrichtung (einmalig)

### 1. Auf GitHub hochladen
1. Auf github.com → **New repository** → Name z. B. `redline-website` → **Public** → *Create repository*.
   *Public ist nötig*, sonst können Fahrer die Installer nicht herunterladen.
2. *uploading an existing file* klicken und **den Inhalt dieses Ordners** hineinziehen (nicht den Ordner selbst). Alternativ mit GitHub Desktop.
3. *Commit changes*.

### 2. Mit Vercel verbinden
1. Auf vercel.com mit GitHub anmelden → **Add New… → Project** → das Repository importieren.
2. Framework Preset: **Other**. Build-Einstellungen leer lassen.
3. Unter **Environment Variables** eintragen:
   - `GITHUB_REPO` = `dein-github-name/redline-website`
   - optional `GITHUB_TOKEN` = ein GitHub-Token *ohne* Rechte (nur für ein höheres API-Limit, normalerweise nicht nötig)
4. **Deploy**. Die Seite ist dann unter `https://<projekt>.vercel.app` erreichbar. Eigene Domain: Vercel → Settings → Domains.

Ohne `GITHUB_REPO` zeigt die Seite „Noch keine Version veröffentlicht“. Alternativ kannst du den Namen direkt in `api/_github.js` eintragen.

## Neue Version veröffentlichen

1. Im App-Projekt `version` in `frontend/package.json` erhöhen und den Installer bauen:
   `powershell -ExecutionPolicy Bypass -File scripts\build-installer.ps1 -ServerUrl http://…`
2. Auf GitHub im Repository → **Releases → Draft a new release** (oder unten auf der Website *Admin: Neue Version veröffentlichen*).
3. **Tag**: `v1.1.0` (Format `1.2.0`, Vorabversionen `1.2.0-beta`; das `v` ist optional).
4. Beschreibung = Changelog. Zeilen mit `-` werden zu Aufzählungspunkten, `**fett**` und Links gehen auch.
5. Die `.exe` aus `frontend/release/` in das Feld *Attach binaries* ziehen (`.exe`, `.msi` oder `.zip`).
6. **Publish release**. Nach spätestens 2 Minuten steht die Version auf der Website.

- **Vorabversion**: Haken bei *Set as a pre-release* oder Tag mit `-beta`. Sie erscheint in der Liste, wird aber nicht „Aktuell“.
- **Version zurückziehen**: Release auf GitHub löschen oder wieder zum Entwurf machen.
- Die SHA-256-Prüfsumme zeigt GitHub automatisch an; die Seite übernimmt sie.

## Chat Bot veröffentlichen (Reiter „Chat Bot“)

Genauso wie oben, nur mit **Tag-Präfix `chatbot-`**:

- Tag `chatbot-v1.0.0` → erscheint **nur** im Reiter *Chat Bot*.
- Tag `v1.0.0` (ohne Präfix) → erscheint **nur** auf der Hauptseite (Performance Center).
- Unten im Chat-Bot-Reiter führt *Admin: Neue Chat-Bot-Version veröffentlichen* direkt zu GitHub, das Präfix ist schon eingetragen.
- Erlaubte Dateien: `.exe`, `.msi`, `.zip`. Vorabversionen: `chatbot-v1.1.0-beta`.
- Soll der Chat Bot in einem **eigenen Repository** liegen: in Vercel zusätzlich `CHATBOT_REPO` = `dein-name/chatbot-repo` setzen (Tags dort trotzdem mit `chatbot-v…`).

Die Texte der Chat-Bot-Seite (Überschrift, Beschreibung, Einrichtungsschritte) stehen in `chatbot.html` und können frei angepasst werden.

## Feste Links
- `https://<deine-seite>/download/latest`: neueste Version des Performance Centers
- `https://<deine-seite>/download/chatbot/latest`: neueste Version des Chat Bots

## Lokal testen (optional)
Mit installiertem Node.js 18+:
```powershell
$env:GITHUB_REPO = "dein-github-name/redline-website"
node dev/server.mjs      # http://127.0.0.1:3000
```
