import { TaskDraft } from './importLogistica';

type T = Omit<TaskDraft, 'precisaRevisao' | 'horarioComparacao'> & { hc?: string };
const mk = (t: T): TaskDraft => {
  const { hc, ...resto } = t;
  return { ...resto, horarioComparacao: hc ?? resto.horario.slice(0, 5), precisaRevisao: false };
};

const CLEBER = 'RESIDENCIAL JARDIM PRIMAVERA - ALAMEDA DAS CÁSSIAS 240, JARDIM PRIMAVERA, LOUVEIRA/SP';
const MARIA = 'CONDOMÍNIO VISTA ALEGRE SEDE - RUA JAVAÉS 180, VINHEDO/SP';
const BRANDON = 'R. JOSÉ DE TOLEDO NETO, 40 - CHÁCARA RECANTO DA COLINA VERDE, CAMPINAS - SP';
const GABRIEL = 'CONDOMÍNIO VILLAGIO DI FIRENZE - R. HERMANTINO COELHO, 77 - MANSÕES SANTO ANTÔNIO, CAMPINAS - SP (APTO 121, TORRE 4) - montagem em frente ao salão de festas';
const MANG = 'Mangueira se necessário.';

/** Logística de 28/12/2026 a 03/01/2027 (PDF "LOGÍSTICA ANO NOVO FINAL"). Detergentes viram aviso e item do checklist. */
export const LOGISTICA_ANO_NOVO: TaskDraft[] = [
  mk({ data: '2026-12-28', horario: '09:30/10:00', hc: '09:30', tipo: 'MONTAGEM', cliente: 'CLEBER BOZZI', brinquedo: 'FUTEBOL DO BRASIL', telefone: '19 98207-2717', endereco: CLEBER, valor: '560', detergentes: 20, observacoes: `Deixar 20 detergentes neutros e bola. ${MANG} R$ 560,00 a receber. Retirada na terça 29/12 às 18:00.` }),
  mk({ data: '2026-12-29', horario: '18:00', tipo: 'RETIRADA', cliente: 'CLEBER BOZZI', brinquedo: 'FUTEBOL', telefone: '19 98207-2717', endereco: CLEBER }),
  mk({ data: '2026-12-31', horario: '17:00', tipo: 'MONTAGEM', cliente: 'MARIA MEDEIROS', brinquedo: 'FUTEBOL (CAPA AZUL) + CAMA ELÁSTICA GRANDE', telefone: '19 99779-4333', endereco: MARIA, valor: '710', detergentes: 10, observacoes: `Deixar 10 detergentes neutros e bola. ${MANG} R$ 710,00 a receber (R$ 560,00 + R$ 150,00 da cama elástica grande). Retirada em 01/01 às 16:00.` }),
  mk({ data: '2027-01-01', horario: '16:00', tipo: 'RETIRADA', cliente: 'MARIA MEDEIROS', brinquedo: 'FUTEBOL (CAPA AZUL) + CAMA ELÁSTICA GRANDE', telefone: '19 99779-4333', endereco: MARIA, observacoes: 'CPF/CNPJ: 146.205.658-06.' }),
  mk({ data: '2027-01-01', horario: '09:30/10:00', hc: '09:30', tipo: 'MONTAGEM', cliente: 'BRANDON NEYLO DELLAMODARME', brinquedo: 'FUTEBOL DO BRASIL', telefone: '19 98304-5048', endereco: BRANDON, valor: '1050', detergentes: 35, observacoes: `Deixar 35 detergentes neutros e bola. ${MANG} Valor a receber: R$ 1.050,00. Retirada em 03/01 às 15:00.` }),
  mk({ data: '2027-01-02', horario: '10:00', tipo: 'MONTAGEM', cliente: 'GABRIEL REMEDIO', brinquedo: 'LEÃO', telefone: '19 98198-9912', endereco: GABRIEL, valor: '180', observacoes: 'Deixar 2 E.V.A.s na frente do brinquedo. Valor a receber: R$ 180,00. Evento até 17:30.' }),
  mk({ data: '2027-01-02', horario: '17:30', tipo: 'RETIRADA', cliente: 'GABRIEL REMEDIO', brinquedo: 'LEÃO', telefone: '19 98198-9912', endereco: GABRIEL }),
  mk({ data: '2027-01-03', horario: '15:00', tipo: 'RETIRADA', cliente: 'BRANDON NEYLO DELLAMODARME', brinquedo: 'FUTEBOL DO BRASIL', telefone: '19 98304-5048', endereco: BRANDON }),
];
