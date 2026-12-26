/**
 * Identidade da empresa que usa o sistema. Cada instalação define os valores pelas variáveis
 * NEXT_PUBLIC_MARCA_* (arquivo .env.local / .env.production). Nada de nome, CNPJ, logo ou
 * endereço de empresa fica escrito no código.
 */
const env = (v: string | undefined, padrao: string) => (v && v.trim() ? v.trim() : padrao);

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const nome = env(process.env.NEXT_PUBLIC_MARCA_NOME, 'Minha Locadora');
const instagram = env(process.env.NEXT_PUBLIC_MARCA_INSTAGRAM, '').replace(/^@/, '');

export const MARCA = {
  /** Nome fantasia, mostrado no app, nas mensagens e no contrato. */
  nome,
  /** Nome do app instalado no celular. */
  nomeApp: env(process.env.NEXT_PUBLIC_MARCA_NOME_APP, nome),
  /** Descrição curta da atividade, ex: "Locação de brinquedos". */
  atividade: env(process.env.NEXT_PUBLIC_MARCA_ATIVIDADE, 'Locação de equipamentos'),
  razaoSocial: env(process.env.NEXT_PUBLIC_MARCA_RAZAO_SOCIAL, nome),
  cnpj: env(process.env.NEXT_PUBLIC_MARCA_CNPJ, ''),
  site: env(process.env.NEXT_PUBLIC_MARCA_SITE, ''),
  email: env(process.env.NEXT_PUBLIC_MARCA_EMAIL, ''),
  telefone: env(process.env.NEXT_PUBLIC_MARCA_TELEFONE, ''),
  instagram, // sem @
  instagramUrl: instagram ? `https://www.instagram.com/${instagram}/` : '',
  /** Link para o cliente avaliar a empresa no Google. */
  linkGoogle: env(process.env.NEXT_PUBLIC_MARCA_LINK_GOOGLE, ''),
  /** Chave Pix padrão (o admin pode trocar em Configurações). */
  chavePix: env(process.env.NEXT_PUBLIC_MARCA_CHAVE_PIX, ''),
  cidade: env(process.env.NEXT_PUBLIC_MARCA_CIDADE, 'Sua cidade'),
  /** Prefixo do link curto enviado ao cliente (só letras e números). */
  slug: env(process.env.NEXT_PUBLIC_MARCA_SLUG, nome.toLowerCase().replace(/[^a-z0-9]/g, '')).slice(0, 14) || 'contrato',
  /** Logo (caminho dentro de /public ou endereço completo). */
  logoUrl: env(process.env.NEXT_PUBLIC_MARCA_LOGO_URL, `${BASE_PATH}/logo.svg`),
  /** Centro do mapa quando ainda não há ninguém em campo. */
  mapaCentro: [
    Number(env(process.env.NEXT_PUBLIC_MARCA_MAPA_LAT, '-23.55')),
    Number(env(process.env.NEXT_PUBLIC_MARCA_MAPA_LNG, '-46.63')),
  ] as [number, number],
  /** Base da operação (onde ficam os equipamentos). */
  base: {
    nome: env(process.env.NEXT_PUBLIC_MARCA_BASE_NOME, 'BASE / EMPRESA'),
    linha1: env(process.env.NEXT_PUBLIC_MARCA_BASE_LINHA1, ''),
    endereco: env(process.env.NEXT_PUBLIC_MARCA_BASE_ENDERECO, ''),
    complemento: env(process.env.NEXT_PUBLIC_MARCA_BASE_COMPLEMENTO, ''),
  },
};
