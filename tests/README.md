# Code-Tests (lokal)

App lokal starten: `python3 -m http.server 8765` im Projektordner.

- `node tests/security.js` – Import-Validierung, sichere Darstellung und Wallet-Farben (ohne Playwright).
- `node tests/roundtrip.js` – jede Code-Art in der Kartenansicht (iPhone-Größe) zeichnen und wieder einlesen.
- `node tests/bench_gen.js` – 126 Test-Screenshots/Fotos nach /tmp/bench erzeugen; dann nach `.bench/` im Projektordner kopieren.
- `node tests/bench_run.js http://localhost:8765` – Erkennung auf diesen Bildern messen.
- `node tests/cam.js <bildname>` – Kamera-Scanner mit einem Video (y4m in /tmp) testen.
