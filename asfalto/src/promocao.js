// Cartão de promoção: avisa a nova patente e o que ela libera.
import { RANKS, WEAPONS, TURFS, BUSINESSES, perks } from './crime.js';
import { SLOTS } from './comboio.js';
import { heliCount, jetCount } from './aerea.js';
import { ESTATES } from './mansoes.js';
import { FLEET } from './imperio.js';

const list = (items) => items.join(', ');
export function benefits(rank, prev) {
  const out = [], between = (r) => r !== undefined && r > prev && r <= rank;
  const house = ESTATES.filter((e) => between(e.rank)).at(-1);
  if (house) out.push(`🏠 Casa nova: ${house.name}, em condomínio fechado${house.pad ? ', com heliponto' : ''} e carros na garagem. O jogo passa a começar nela`);
  if (RANKS[rank].crew) out.push(`🕴️ Até ${RANKS[rank].crew} capangas`);
  const cars = SLOTS.filter((s) => s.min <= rank && s.kind === 'car').length, motos = SLOTS.filter((s) => s.min <= rank && s.kind === 'moto').length;
  if (SLOTS.some((s) => between(s.min))) out.push(`🚘 Comboio com ${cars} carro(s)${motos ? ` e ${motos} motos` : ''}`);
  if (heliCount(rank) > heliCount(prev)) out.push(`🚁 ${heliCount(rank)} helicóptero(s) de escolta com atiradores nas portas${rank >= 8 ? ' e mísseis' : ''}`);
  if (jetCount(rank) > jetCount(prev)) out.push(`✈️ ${jetCount(rank)} caças de escolta com mísseis quando você voa`);
  if (between(4)) out.push('👮 Poder de colocar e tirar o chefe de polícia');
  if (between(5)) out.push('🏛️ Poder sobre o prefeito e ordem contra chefes rivais');
  if (between(7)) out.push('🤫 Ordem para calar autoridades inimigas');
  if (between(9)) out.push('🇧🇷 Poder de eleger ou derrubar o presidente');
  if (between(2)) out.push('🚗 Carro da Família com motorista');
  if (between(3)) out.push('🤝 Reunião de chefes na Casa da Família');
  if (between(4)) out.push('✈️ Jatinho e helicóptero da Família');
  if (between(7)) out.push('💼 Lavar dinheiro pelo celular (fica 85%)');
  const guns = WEAPONS.filter((w) => between(w.rank)).map((w) => w.name);
  if (guns.length) out.push(`🔫 Armas na armaria: ${list(guns)}`);
  const shops = BUSINESSES.filter((b) => between(b.rank)).map((b) => b.name);
  if (shops.length) out.push(`🏪 Pode comprar: ${list(shops)}`);
  const turfs = TURFS.filter((t) => between(t.rank)).map((t) => t.name);
  if (turfs.length) out.push(`🚩 Territórios liberados: ${list(turfs)}`);
  const buy = FLEET.filter((v) => between(v.rank)).map((v) => v.name);
  if (buy.length) out.push(`🔑 Na garagem da Família: ${list([...new Set(buy)])}`);
  out.push(`📈 Renda +${Math.round((perks(rank).income - 1) * 100)}%, serviços +${Math.round((perks(rank).job - 1) * 100)}%`);
  return out;
}

export function createPromo(goHome) {
  const box = document.createElement('div');
  box.id = 'promo';
  box.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;display:none;flex-direction:column;gap:8px;width:min(92vw,520px);max-height:88vh;overflow:auto;padding:18px 20px;border-radius:16px;border:2px solid #ffd23f;background:#0d1117f2;color:#fff;font:500 14px/1.45 system-ui';
  document.body.append(box);
  const el = (tag, text, style) => { const e = document.createElement(tag); e.textContent = text; e.style.cssText = style || ''; return e; };
  const close = () => { box.style.display = 'none'; };
  const button = (text, color, ink, action) => {
    const b = el('button', text, `border:0;border-radius:10px;padding:10px;font:700 14px system-ui;cursor:pointer;background:${color};color:${ink}`);
    b.onclick = () => { b.blur(); close(); action?.(); };
    return b;
  };
  return {
    get open() { return box.style.display !== 'none'; },
    close,
    show(title, lines, house) {
      box.replaceChildren(el('small', '⭐ VOCÊ SUBIU DE PATENTE', 'color:#ffd23f;font-weight:800;letter-spacing:2px'), el('b', title, 'font-size:24px'),
        ...lines.map((t) => el('div', t)),
        ...(house ? [button('Traçar rota até a casa nova', '#1c6b3a', '#fff', goHome)] : []), button('Continuar', '#ffd23f', '#111', null));
      box.style.display = 'flex';
    },
  };
}
