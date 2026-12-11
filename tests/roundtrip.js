// Prüft: Nummer -> Barcode auf der Kartenansicht (iPhone-Größe) -> wieder einlesen -> gleich?
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/index.html';
const CASES = [
  ['code128', 'ABC-12345'], ['code128', '4006381333931234567890'], ['code128', '12345678901234567890123456'],
  ['code128', 'abc def 1/2'], ['code128', '0012345'],
  ['ean13', '4006381333931'], ['ean13', '400638133393'], ['ean13', '4006381333932'],
  ['ean8', '96385074'], ['ean8', '9638507'],
  ['upca', '036000291452'], ['upca', '03600029145'],
  ['upce', '01234565'], ['upce', '0123456'],
  ['code39', 'CODE39-TEST'], ['code39', 'abc123'],
  ['code93', 'TEST93'], ['itf', '12345678'], ['itf', '1234567'],
  ['codabar', 'A40156B'], ['codabar', '40156'], ['codabar', 'a40156b'],
  ['qr', 'https://example.com/karte?id=123&x=ä'], ['qr', 'Grüße – Kunde 12345 €'], ['qr', '  1234  '],
  ['datamatrix', 'DM-123456789'], ['datamatrix', 'Ümlaut ß'],
  ['pdf417', 'PDF417 Kundenkarte 1234567890'], ['aztec', 'AZTEC-1234567']
];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(URL); await p.waitForTimeout(500);
  let fails = 0;
  for (const [format, number] of CASES) {
    await p.evaluate(({ format, number }) => {
      document.querySelector('#app').innerHTML = `<div class="show"><div class="face" style="background:#c00"><div id="code-slot" style="width:100%"></div></div></div>`;
      fillCode(document.querySelector('#code-slot'), { format, number });
    }, { format, number });
    const box = await p.$('#code-slot .barcode-box');
    if (!box) { const w = await p.textContent('#code-slot'); console.log(`WARN ${format} "${number}": ${w.slice(0, 60)}`); continue; }
    const geo = await p.evaluate(() => { const c = document.querySelector('#code-slot canvas'); const r = c.getBoundingClientRect(); return { cw: c.width, ch: c.height, w: r.width, h: r.height, dpr: devicePixelRatio }; });
    const png = await box.screenshot();
    const res = await p.evaluate(async src => {
      if (window.ZXingWASM) { const img = await loadImage(src); const best = bestResult(await ZXingWASM.readBarcodes(toImageData(img, 4000), READ_OPTS)); return best ? resultToCode(best) : { err: 'nichts' }; }
      const reader = makeReader();
      try { const r = await reader.decodeFromImageUrl(src); return resultToCode(r); } catch (e) { return { err: String(e) }; }
    }, 'data:image/png;base64,' + png.toString('base64'));
    const ratio = (geo.w * geo.dpr / geo.cw);
    const want = await p.evaluate(({format, number}) => { const t = prepareText(number, format); if (/^(ean13|ean8|upca)$/.test(format) && !gtinValid(t)) { /* Prüfziffer ergänzt */ return null; } return t; }, {format, number}).catch(() => number);
    const ok = (want === null ? res.number?.startsWith(number) : res.number === want) && res.format === format;
    if (!ok) fails++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${format.padEnd(10)} ${JSON.stringify(number).padEnd(42)} -> ${JSON.stringify(res.number ?? res.err)} (${res.format || ''}) scale x${ratio.toFixed(2)}`);
  }
  console.log('Fehler:', fails, 'von', CASES.length);
  await b.close();
})();
