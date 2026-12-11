const { chromium } = require('playwright');
(async () => {
  for (const f of process.argv.slice(2)) {
    const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=/tmp/${f}.y4m`] });
    const ctx = await b.newContext({ permissions: ['camera'] }); const p = await ctx.newPage();
    p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(300);
    const t0 = Date.now();
    const r = await p.evaluate(() => Promise.race([openScanner(), new Promise(r => setTimeout(() => r('timeout'), 15000))]));
    console.log(f, '->', JSON.stringify(r), (Date.now() - t0) + 'ms', 'Scanner zu:', !(await p.$('.scanner')));
    await b.close();
  }
})();
