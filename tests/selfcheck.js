const { chromium } = require('playwright');
const CASES = [['ean13','2409271294473'],['code128', 'ABC-12345'], ['code128', '4006381333931234567890'], ['code128','abc def 1/2'], ['ean13', '400638133393'], ['ean8', '96385074'], ['upca', '036000291452'], ['upce', '01234565'], ['code39', 'abc123'], ['code93', 'TEST93'], ['itf', '1234567'], ['codabar', '40156'], ['qr', 'https://example.com/karte?id=123&x=ä'], ['datamatrix', 'DM-123456789'], ['pdf417', 'PDF417 Kundenkarte 1234567890'], ['aztec', 'AZTEC-1234567'], ['code128','12345678901234567890123456']];
(async () => {
  const b = await chromium.launch();
  for (const vp of [{width:390,height:844,dpr:3},{width:375,height:667,dpr:2},{width:430,height:932,dpr:3}]) {
  const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  let bad=0;
  for (const [format, number] of CASES) {
    const r = await p.evaluate(async ({ format, number }) => {
      document.querySelector('.scanmode')?.remove();
      document.querySelector('#app').innerHTML = `<div class="show"><div class="face" style="background:#c00"><div id="code-slot" style="width:100%"></div></div></div>`;
      const card={ format, number, name:'Test' };
      fillCode(document.querySelector('#code-slot'), card);
      const self = await selfCheck(document.querySelector('#code-slot canvas'), card);
      openScanMode(card);
      const c=document.querySelector('.scanmode canvas'); const rc=c.getBoundingClientRect();
      return { self, w: rc.width, h: rc.height, fits: rc.left>=0 && rc.right<=innerWidth, perModuleOk: Number.isInteger(c.width/ (rc.width*devicePixelRatio)) };
    }, { format, number });
    const png = await (await p.$('.scanmode')).screenshot();
    const dec = await p.evaluate(async src => { const img = await loadImage(src); const best = bestResult(await ZXingWASM.readBarcodes(toImageData(img, 4000), READ_OPTS)); return best ? resultToCode(best) : null; }, 'data:image/png;base64,'+png.toString('base64'));
    const ok = r.self===true && dec && dec.format===format && r.fits;
    if(!ok) bad++;
    console.log(vp.width, ok?'OK  ':'FAIL', format, number, JSON.stringify(r), dec&&dec.number);
    if (format==='ean13' && number.startsWith('240') && vp.width===390) await p.screenshot({path:'/home/claude/img/scan.png'});
  }
  console.log('Fehler', bad); await ctx.close(); }
  await b.close();
})();
