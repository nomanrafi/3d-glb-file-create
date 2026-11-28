const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 900 } });
  p.on('console', m => console.log('console:', m.text()));
  await p.goto('http://127.0.0.1:8765/index.html?w=900&h=900&src=bitcoin_glass.glb');
  await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.waitForTimeout(4000);
  await p.screenshot({ path: '/data/project/output/preview/viewer_threejs.png' });
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
