// uso: node tools/convert.cjs <pasta_dos_avatares> <bundle_de_convert.js> <saida>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [src, bundle, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log(e.message));
  await p.route('http://x/**', (r) => {
    const rel = decodeURIComponent(new URL(r.request().url()).pathname);
    if (rel === '/') return r.fulfill({ contentType: 'text/html', body: '<body></body>' });
    const file = path.join(src, rel.replace(/^\/av\//, ''));
    return fs.existsSync(file) ? r.fulfill({ body: fs.readFileSync(file), headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status: 404 });
  });
  await p.goto('http://x/');
  await p.addScriptTag({ path: bundle });
  fs.mkdirSync(out, { recursive: true });
  for (const name of fs.readdirSync(src).filter((n) => n !== 'anim')) {
    fs.writeFileSync(`${out}/${name}.glb`, Buffer.from(await p.evaluate((n) => window.avatar(n), name), 'base64'));
    console.log(name, (fs.statSync(`${out}/${name}.glb`).size / 1024) | 0, 'KB');
  }
  for (const sex of ['m', 'f']) {
    const r = await p.evaluate((s) => window.clips(s), sex);
    fs.writeFileSync(`${out}/anim_${sex}.glb`, Buffer.from(r.data, 'base64'));
    console.log('anim', sex, r.tracks, r.dur, (fs.statSync(`${out}/anim_${sex}.glb`).size / 1024) | 0, 'KB');
  }
  await b.close();
})();
