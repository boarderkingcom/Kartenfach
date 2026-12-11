const { chromium } = require('playwright'); const fs = require('fs');
const CODES = [['ean13','4006381333931'],['ean13','2000123456782'],['ean13','4311501490013'],['code128','285966606501'],['code128','9276011234567890'],
 ['code128','30812345678901234567'],['code128','XUFX4K5R'],['code128','PB-1234-5678'],['qr','https://example.com/m/123456789'],['qr','KUNDE:9988776655'],
 ['pdf417','1234567890123456'],['aztec','DB-ABC123456'],['datamatrix','MEMBER 1234567'],['upca','036000291452'],['ean8','96385074'],['code39','CARD12345'],
 ['itf','12345678901234'],['codabar','A1234567890B'],['code93','LOYAL93X'],['upce','01234565']];
const VARIANTS = ['clean','small','photo','photo-hard','rotated90','dark'];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(300);
  const list = [];
  for (const [f, n] of CODES) for (const v of VARIANTS) {
    const url = await p.evaluate(([f, n, v]) => {
      const W = 1170, H = 2532;
      const bc = document.createElement('canvas'); drawBarcode(bc, n, f, 4);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      x.fillStyle = '#f2f2f7'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#000'; x.font = '600 44px sans-serif'; x.fillText('9:41', 60, 80); x.fillText('Details', 900, 200);
      x.fillStyle = '#c8102e'; x.beginPath(); x.roundRect(60, 260, W - 120, 1200, 40); x.fill();
      x.fillStyle = '#fff'; x.font = '700 70px sans-serif'; x.fillText('Testmarkt', 120, 380);
      const frac = v === 'small' ? 0.35 : 0.72;
      const lin = !['qr','datamatrix','aztec'].includes(f);
      const bw = (W - 240) * (lin ? frac : frac * 0.7), bh = lin ? (f === 'pdf417' ? bw * bc.height / bc.width : 300) : bw;
      x.fillStyle = '#fff'; x.beginPath(); x.roundRect(100, 520, W - 200, bh + 120, 30); x.fill();
      x.imageSmoothingEnabled = true;
      x.drawImage(bc, (W - bw) / 2, 580, bw, bh);
      x.fillStyle = '#fff'; x.font = '500 56px monospace'; x.fillText(n, 120, 580 + bh + 200);
      let out = c;
      const t = document.createElement('canvas'); const tx = t.getContext('2d');
      if (v.startsWith('photo')) {
        const hard = v === 'photo-hard';
        t.width = 1600; t.height = 2200; tx.fillStyle = '#555'; tx.fillRect(0, 0, t.width, t.height);
        tx.filter = `blur(${hard ? 2.2 : 1.2}px) contrast(${hard ? 0.6 : 0.85}) brightness(${hard ? 1.15 : 1})`;
        tx.translate(800, 1100); tx.rotate((hard ? 9 : 4) * Math.PI / 180); tx.transform(1, hard ? 0.06 : 0.03, hard ? -0.05 : 0, 1, 0, 0);
        tx.drawImage(c, -W * 0.6, -H * 0.5, W * 1.2, H * 1.2);
        tx.setTransform(1, 0, 0, 1, 0, 0); tx.filter = 'none';
        const id = tx.getImageData(0, 0, t.width, t.height), d = id.data, amp = hard ? 50 : 22;
        for (let i = 0; i < d.length; i += 4) { const r = (Math.random() - 0.5) * amp; d[i] += r; d[i + 1] += r; d[i + 2] += r; }
        tx.putImageData(id, 0, 0); out = t;
        return out.toDataURL('image/jpeg', hard ? 0.6 : 0.75);
      }
      if (v === 'rotated90') { t.width = H; t.height = W; tx.translate(H, 0); tx.rotate(Math.PI / 2); tx.drawImage(c, 0, 0); out = t; }
      if (v === 'dark') { t.width = W; t.height = H; tx.filter = 'invert(1)'; tx.drawImage(c, 0, 0); out = t; }
      return out.toDataURL('image/jpeg', 0.85);
    }, [f, n, v]);
    const name = `${f}_${n.replace(/[^A-Za-z0-9]/g, '')}_${v}.jpg`;
    fs.writeFileSync('/tmp/bench/' + name, Buffer.from(url.split(',')[1], 'base64'));
    list.push({ name, f, n, v });
  }
  // Negativ-Beispiele: nur Text, keine Codes
  for (let i = 0; i < 6; i++) {
    const url = await p.evaluate(i => { const c = document.createElement('canvas'); c.width = 1170; c.height = 2532; const x = c.getContext('2d');
      x.fillStyle = ['#fff','#0046aa','#e3000f','#222','#ffd400','#eee'][i]; x.fillRect(0, 0, 1170, 2532); x.fillStyle = i % 2 ? '#fff' : '#000';
      x.font = '48px sans-serif'; for (let y = 120; y < 2500; y += 70) x.fillText('Kundennummer 1234 5678 9012 ||| lllll IIIII ' + y, 30 + (y % 50), y);
      for (let k = 0; k < 40; k++) x.fillRect(100 + k * 23, 1200, k % 3 + 2, 180);
      return c.toDataURL('image/jpeg', 0.8); }, i);
    const name = `neg_${i}.jpg`; fs.writeFileSync('/tmp/bench/' + name, Buffer.from(url.split(',')[1], 'base64')); list.push({ name, f: 'none', n: '', v: 'neg' });
  }
  fs.writeFileSync('/tmp/bench/list.json', JSON.stringify(list));
  console.log(list.length, 'Bilder');
  await b.close();
})();
