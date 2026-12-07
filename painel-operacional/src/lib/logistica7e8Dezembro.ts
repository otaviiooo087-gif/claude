import { TaskDraft } from './importLogistica';

const base = { precisaRevisao: false };
const LIVIA = 'CHÁCARA CATALINA - R. RUBENS GOMES BALSAS, 1661 - JOAQUIM EGÍDIO, CAMPINAS - SP (ir pela localização)';
const ACRO = 'CLUBE RESIDENCIAL VISTA CAMPINAS - R 16, CAMPINAS/SP (próximo ao Galeria Shopping) - festa da Fernanda do B14 - montagem no salão ao lado da piscina, conforme imagem';

/** Contratos de 07 e 08/12/2026 (Lívia Borges e ACRO Desenvolvimento Imobiliário), valor a receber = total - sinal. */
export const LOGISTICA_7_E_8_DEZEMBRO: TaskDraft[] = [
  { ...base, data: '2026-12-07', horario: '12:00', horarioComparacao: '12:00', tipo: 'MONTAGEM', cliente: 'LÍVIA BORGES', brinquedo: 'FUTEBOL DE SABÃO COM REDE DE VÔLEI REMOVÍVEL CORES DO BRASIL 10 X 5 METROS', telefone: '19 98367-7397', endereco: LIVIA, valor: '500', observacoes: 'Incluso: 10 detergentes neutros, bola de futebol, mangueira de 30 metros e extensão de tomada. Peso suportado 400 kg. Total R$ 700,00, sinal R$ 200,00 (cobrar R$ 500,00 na chegada). Término: após as 18:00.' },
  { ...base, data: '2026-12-07', horario: 'Após 18:00', horarioComparacao: '18:00', tipo: 'RETIRADA', cliente: 'LÍVIA BORGES', brinquedo: 'FUTEBOL DE SABÃO COM REDE DE VÔLEI REMOVÍVEL CORES DO BRASIL 10 X 5 METROS', telefone: '19 98367-7397', endereco: LIVIA, observacoes: 'Conferir mangueira de 30 m, extensão de tomada e bola antes de sair.' },
  { ...base, data: '2026-12-08', horario: 'Entre 12:00/15:00', horarioComparacao: '12:00', tipo: 'MONTAGEM', cliente: 'FERNANDA (ACRO DESENVOLVIMENTO IMOBILIÁRIO LTDA)', brinquedo: 'PULA PULA LEÃOZINHO COM OBSTÁCULO E JOÃO BOBO DENTRO 3,00 X 3,00 X 3,30', telefone: '19 99623-2810', endereco: ACRO, valor: '210', observacoes: 'Contratante: ACRO Desenvolvimento Imobiliário Ltda, CNPJ 41.609.002/0001-60. Peso suportado 100/120 kg. Total R$ 300,00, sinal R$ 90,00 (cobrar R$ 210,00 na chegada). Término: 21:00.' },
  { ...base, data: '2026-12-08', horario: '21:00', horarioComparacao: '21:00', tipo: 'RETIRADA', cliente: 'FERNANDA (ACRO DESENVOLVIMENTO IMOBILIÁRIO LTDA)', brinquedo: 'PULA PULA LEÃOZINHO COM OBSTÁCULO E JOÃO BOBO DENTRO 3,00 X 3,00 X 3,30', telefone: '19 99623-2810', endereco: ACRO, observacoes: 'Retirar no salão ao lado da piscina.' },
];
