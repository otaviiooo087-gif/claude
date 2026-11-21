import { TaskDraft } from './importLogistica';

type T = Omit<TaskDraft, 'precisaRevisao' | 'horarioComparacao'> & { hc?: string };
const mk = (t: T): TaskDraft => {
  const { hc, ...resto } = t;
  return { ...resto, horarioComparacao: hc ?? resto.horario.slice(0, 5), precisaRevisao: false };
};

const CLAUDIA = 'ANTONIO CARLOS COUTO DE BARROS 985, VILA BOURBON - SOUSAS - CAMPINAS/SP (IGREJA DO NAZARENO - DISTRITO CAMPINAS)';
const TATIANE = 'CHÁCARA PALM BEACH - R. AGOSTINHO ANTONIO SOLINSKI, R. FONTE MÉCIA, 05, VALINHOS - SP (aparece assim, com as duas ruas, no Waze)';
const PABLO = 'CONDOMÍNIO RESIDENCIAL BENITO JUAREZ - TRAVESSA JORGE NORTON, N40, BOSQUE, CAMPINAS/SP (APTO 162 A) - montagem no salão de festas';
const LENNA = 'RUA DR. ALCINDO DUARTE DA CONCEIÇÃO, EM FRENTE AO NÚMERO 560, CAMPO BELO 1, CAMPINAS/SP (é na chácara em frente ao 560, portão laranja de esquina)';
const CARINA = 'CHÁCARA M&T (SÍTIO M&T) - RODOVIA ADHEMAR PEREIRA DE BARROS, S/N, BANANAL, CAMPINAS - SP';

/** Logística de 21 e 22/11/2026 (PDF "LOGÍSTICA 21 E 22 DE NOVEMBRO"), revisada à mão. */
export const LOGISTICA_21_E_22_NOVEMBRO: TaskDraft[] = [
  // ---------- SÁBADO 21/11 ----------
  mk({ data: '2026-11-21', horario: '07:30', tipo: 'MONTAGEM', cliente: 'CLAUDIA - IGREJA DO NAZARENO', brinquedo: 'FUTEBOL BRASIL', telefone: '19 98720-7766', endereco: CLAUDIA, observacoes: 'Chegar no local às 7:30 (precisa chegar antes das 9:00). Levar 15 detergentes e bola. Tempo estimado até aqui: 20 min. Evento até 17:00; retirada às 16:00.' }),
  mk({ data: '2026-11-21', horario: '08:30/09:00', hc: '08:30', tipo: 'MONTAGEM', cliente: 'TATIANE REGINA SOUZA MESTRINER', brinquedo: 'FUTEBOL AZUL E LARANJA', telefone: '19 99337-1882', endereco: TATIANE, observacoes: 'Precisa chegar antes das 11:00. Levar 10 detergentes e bola. CPF/CNPJ: 42997579805. Tempo estimado até aqui: 25 min. Retirada às 17:00.' }),
  mk({ data: '2026-11-21', horario: '10:00', tipo: 'MONTAGEM', cliente: 'PABLO BERNARDINETTE', brinquedo: 'PISCINA DE BOLINHAS GRANDE', telefone: '19 99163-0131', endereco: PABLO, observacoes: 'Chegar antes das 12:00. Colocar 2 EVAs na entrada. Tempo estimado até aqui: 17 min. Retirada entre 18:00 e 21:00.' }),
  mk({ data: '2026-11-21', horario: '11:30', tipo: 'MONTAGEM', cliente: 'LENNA (FRANKISLENE ALVES ROCHA)', brinquedo: 'MINI COM PISCINA DE BOLINHAS', telefone: '19 97401-3584', endereco: LENNA, observacoes: 'Precisa chegar antes das 12:30. Amarrar o brinquedo se possível e passar o produto; montar na sombra, se houver essa opção. Evento 18:00/19:30.' }),
  mk({ data: '2026-11-21', horario: '16:00', tipo: 'RETIRADA', cliente: 'CLAUDIA - IGREJA DO NAZARENO', brinquedo: 'FUTEBOL BRASIL', telefone: '19 98720-7766', endereco: CLAUDIA, observacoes: 'Tempo estimado até aqui: 20 min.' }),
  mk({ data: '2026-11-21', horario: '17:00', tipo: 'RETIRADA', cliente: 'TATIANE REGINA SOUZA MESTRINER', brinquedo: 'FUTEBOL AZUL E LARANJA', telefone: '19 99337-1882', endereco: TATIANE, observacoes: 'Tempo estimado até aqui: 30 min.' }),
  mk({ data: '2026-11-21', horario: '18:00/18:30', hc: '18:00', tipo: 'RETIRADA', cliente: 'LENNA (FRANKISLENE ALVES ROCHA)', brinquedo: 'MINI COM PISCINA DE BOLINHAS', telefone: '19 97401-3584', endereco: LENNA, observacoes: 'Chegar antes das 19:30 para a retirada; local reservado até as 20:00. Tempo estimado até aqui: 19 min.' }),
  mk({ data: '2026-11-21', horario: '19:30/20:00', hc: '19:30', tipo: 'RETIRADA', cliente: 'PABLO BERNARDINETTE', brinquedo: 'PISCINA DE BOLINHAS GRANDE', telefone: '19 99163-0131', endereco: PABLO, observacoes: 'Retirada entre 18:00 e 21:00 (retirar no salão de festas).' }),
  // ---------- DOMINGO 22/11 ----------
  mk({ data: '2026-11-22', horario: '09:30', tipo: 'MONTAGEM', cliente: 'CARINA CAMPOPIANO TEIXEIRA', brinquedo: 'FUTEBOL CORES DO BRASIL', telefone: '19 98410-0253', endereco: CARINA, observacoes: 'Ir pela localização. Bairro Bananal, saída para Jaguariúna: após o pedágio, cerca de 2 km no asfalto e apenas 100 metros de estrada de terra e pedregulho. Retirada às 17:00.' }),
  mk({ data: '2026-11-22', horario: '17:00', tipo: 'RETIRADA', cliente: 'CARINA CAMPOPIANO TEIXEIRA', brinquedo: 'FUTEBOL CORES DO BRASIL', telefone: '19 98410-0253', endereco: CARINA, observacoes: 'Não esquecer a bola de futebol e a mangueira no local.' }),
];
