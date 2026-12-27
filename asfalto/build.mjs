// Junta o código e o Three.js num único HTML que abre direto no navegador.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const { outputFiles } = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false,
  loader: { '.glb': 'base64', '.jpg': 'base64', '.hdr': 'base64' },
  legalComments: 'none',
  banner: { js: '/* Personagens: Microsoft Rocketbox, (c) 2020 Microsoft, licença MIT (texto em assets/LICENSE-Rocketbox.md) */' },
});
const html = readFileSync('src/index.html', 'utf8')
  .replace('/*GAME*/', () => outputFiles[0].text.replaceAll('</script', '<\\/script'));
writeFileSync('asfalto.html', html);
console.log(`asfalto.html: ${(html.length / 1024).toFixed(0)} KB`);
