// Atualização sozinha no navegador: quando sai versão nova, baixa por trás, salva e troca sem passar pela tela inicial.
const KEY = 'asfalto-volta';
export function createUpdater({ safe, say, snapshot, every = 60000 }) {
  if (!/^https?:$/.test(location.protocol) || window.claude) return;     // no claude.ai a própria página se atualiza
  const loaded = Date.parse(document.lastModified);
  let ready = null, busy = false;
  async function check() {
    if (busy || ready || document.hidden) return;
    busy = true;
    try {
      const head = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
      const when = Date.parse(head.headers.get('last-modified'));
      if (head.ok && when > loaded + 2000) {
        const url = `${location.pathname}?v=${when}`, file = await fetch(url);      // fica no cache: a troca é rápida
        if (file.ok) { await file.blob(); ready = url; say('Atualização nova baixada: aplicando sem perder o seu jogo', 4); }
      }
    } catch { /* sem rede: tenta de novo depois */ }
    busy = false;
  }
  setInterval(check, every);
  setInterval(() => {
    if (!ready || !safe()) return;                        // espera um momento calmo
    try { sessionStorage.setItem(KEY, JSON.stringify(snapshot())); } catch { /* volta para casa */ }
    location.replace(ready); ready = null;
  }, 4000);
  document.addEventListener('visibilitychange', check);
  setTimeout(check, 5000);
}
// devolve onde o jogador estava antes da troca, uma vez só
export function resumePoint() {
  try { const d = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); return d; } catch { return null; }
}
