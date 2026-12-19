# Mono

Persönlicher KI-Assistent fürs Handy. Schlicht, schwarz-weiß, viel Arbeit im Hintergrund.

## Stand: Prototyp v0

Installierbare Web-App (PWA), keine Abhängigkeiten, kein Build. Alles läuft lokal im Browser, es werden keine Daten verschickt.

- **Heute**: Termine, Überschneidungen werden markiert
- **Mono (Chat)**: Startseite. Du schreibst z. B. „Freitag 15 Uhr Zahnarzt“, Mono trägt Termine ein und merkt sich Vorlieben („merk dir …“). Einfache Regeln als Platzhalter für echte KI
  Sprachmodus: Mikrofon-Taste im Chat (Web Speech API, Deutsch). Auf dem iPhone verarbeitet Apple die Sprache, nicht lokal.
- **Gedächtnis**: gemerkte Informationen, löschbar

## Auf dem Handy testen

Ordner über HTTPS ausliefern (z. B. GitHub Pages oder lokal `python3 -m http.server`), im Handy-Browser öffnen, „Zum Home-Bildschirm“ wählen.

## Nächste Schritte

KI-Anbindung, Kalender-/Mail-Zugriff mit Einwilligung, Hintergrundverarbeitung, Datenschutz-Konzept.

## Plan: Regeln zuerst, KI nur bei Bedarf

Eingaben laufen erst durch die einfachen Regeln (Termine, „merk dir …“). Nur was sie nicht verstehen, geht an eine KI. Das spart Kosten und ist schneller. Offen: lokales Modell oder Cloud, und wie Daten geschützt werden.
