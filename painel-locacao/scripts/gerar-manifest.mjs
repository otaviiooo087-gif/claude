// Gera public/manifest.json (nome e cores do app instalado) a partir das variáveis NEXT_PUBLIC_MARCA_*.
// Roda sozinho antes do "npm run dev" e do "npm run build".
import fs from 'node:fs';
import path from 'node:path';

function lerEnv() {
  const env = { ...process.env };
  for (const arq of ['.env.production', '.env.local', '.env']) {
    const p = path.resolve(arq);
    if (!fs.existsSync(p)) continue;
    for (const linha of fs.readFileSync(p, 'utf8').split('\n')) {
      const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return env;
}

const env = lerEnv();
const nome = env.NEXT_PUBLIC_MARCA_NOME || 'Minha Locadora';
const nomeApp = env.NEXT_PUBLIC_MARCA_NOME_APP || nome;
const manifest = {
  name: nomeApp,
  short_name: nomeApp.slice(0, 12),
  description: 'Painel de contratos, logística e equipe em campo.',
  start_url: '.',
  scope: '.',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#ffffff',
  theme_color: env.NEXT_PUBLIC_MARCA_COR || '#1568bb',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.writeFileSync(path.resolve('public/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest.json gerado para "${nomeApp}"`);
