const { chromium } = require('playwright'); const fs = require('fs');
const base = process.argv[2];
const list = JSON.parse(fs.readFileSync('/tmp/bench/list.json'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(base + '/index.html'); await p.waitForTimeout(500);
  const stats = {}; let falsePos = 0, wrong = 0; const t0 = Date.now();
  for (const it of list) {
    const res = await p.evaluate(async name => {
      const blob = await (await fetch('.bench/' + name)).blob();
      return await detectInImage(new File([blob], name, { type: 'image/jpeg' }));
    }, it.name);
    const want = it.f === 'upca' ? it.n : it.n;
    const ok = it.f === 'none' ? !res : !!res && res.number === want;
    if (it.f === 'none' && res) falsePos++;
    if (it.f !== 'none' && res && res.number !== want) { wrong++; console.log('FALSCH', it.name, JSON.stringify(res)); }
    const k = it.v; stats[k] = stats[k] || [0, 0]; stats[k][1]++; if (ok) stats[k][0]++;
    if (!ok && it.f !== 'none' && !res) console.log('nicht gefunden', it.name);
  }
  console.log(JSON.stringify(stats), 'falsch gelesen:', wrong, 'Fehlalarme:', falsePos, 'Zeit s:', (Date.now() - t0) / 1000);
  await b.close();
})();
