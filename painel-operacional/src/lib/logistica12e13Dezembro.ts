import { TaskDraft } from './importLogistica';

type T = Omit<TaskDraft, 'precisaRevisao' | 'horarioComparacao'> & { hc?: string };
const mk = (t: T): TaskDraft => {
  const { hc, ...resto } = t;
  return { ...resto, horarioComparacao: hc ?? resto.horario.slice(0, 5), precisaRevisao: false };
};

const BASE = 'CONDOMÍNIO RESERVA COLONIAL - RUA NILO TORDIN, 431, FAZENDA SÃO JOSÉ, VALINHOS - SP (QUADRA 20, LOTE 12)';
const CDL = 'COLOCAR "CHÁCARA COISA LINDA" NO GPS - AVENIDA SÓCRATES POTYGUARA LUIZ DE CAMARGO (PRÓXIMO AO ENTREVERDES) / OU CONDOMÍNIO BOSQUES DE NOTRE DAME, CAMINHO HUM, LOTE 29, CAMPINAS/SP';
const PAULO = 'CLUBE ATLÉTICO VALINHENSE - AV. ONZE DE AGOSTO, 2095 - VILA EMBARÉ, VALINHOS - SP (quiosque Bambuzal 1)';
const VIAPREV = 'RANCHO MORETE - RUA ANTÔNIO RODRIGUES, R. FONTE MÉCIA, S/N, VALINHOS - SP';
const NUCLEO = 'RUA ANTONIO PEREIRA DA SILVA, 24, VILLAGE CAMPINAS - CAMPINAS/SP';
const POLIANA = 'CHÁCARA GIRASSOL - R. PROFA. LYDIA CROCOMO CARUSO, 06 - PARQUE RURAL FAZENDA SANTA CÂNDIDA, CAMPINAS - SP';
const MARIANA = 'RUA VILSON DE OLIVEIRA, 141 - RESIDENCIAL FLAMBOYANT - HORTOLÂNDIA/SP';
const MONIQUE = 'CONDOMÍNIO RESERVA COLONIAL - RUA DOUTOR TELÉMACO PAIOLI MELGES, Nº 250, QUADRA 10, LOTE 8, LOT. RES. FAZENDA SÃO JOSÉ (casa do Matheus)';
const DET = 'Deixar 10 detergentes, bola de futebol e mangueira, se necessário.';

/** Logística de 12 e 13/12/2026 (PDF "LOGÍSTICA 12 E 13 DE DEZ"). O PDF escreve "Domingo - 12 de dezembro", mas o domingo é 13/12. */
export const LOGISTICA_12_E_13_DEZEMBRO: TaskDraft[] = [
  // ---------- SÁBADO 12/12 ----------
  mk({ data: '2026-12-12', horario: '07:00', tipo: 'MONTAGEM', cliente: 'CDL SUSTENTABILIDADE E ENGENHARIA AMBIENTAL LTDA (SARA)', brinquedo: 'FUTEBOL DE SABÃO AZUL E LARANJA (SACO AZUL) + MINI COM PISCINA + CAMA MÉDIA', telefone: '11 91939-8407', endereco: CDL, observacoes: `A responsável Sara chega por volta das 7:30: chegar e já ir montando no gramado ao lado da piscina (a tomada e a torneira ficam no espaço de madeira, na frente, entre a piscina e o local da montagem). Quando a Sara chegar, pegar a assinatura e cobrar o valor restante. ${DET} Passar produto para escorregar no Mini e limpar a cama elástica (deixar todos os brinquedos sempre limpos no local). Evento até 16:00.` }),
  mk({ data: '2026-12-12', horario: '09:00/09:30', hc: '09:00', tipo: 'LOGISTICA', cliente: 'Carregar na base de operação (casa do Matheus)', brinquedo: 'CAMA MÉDIA + LEÃO + FUTEBOL BRASIL (SACO ROXO) + CAMA GRANDE + BALDE', endereco: BASE, observacoes: 'Carregar cama média e leão, futebol Brasil (saco roxo), cama grande e balde (para a retirada).' }),
  mk({ data: '2026-12-12', horario: '10:00/10:30', hc: '10:00', tipo: 'MONTAGEM', cliente: 'PAULO GABRIEL LATANCIA', brinquedo: 'CAMA MÉDIA + LEÃO', telefone: '19 99223-6326', endereco: PAULO, observacoes: 'Local da montagem: quiosque Bambuzal 1. Limpar os brinquedos se necessário. A festa acaba às 17:00; retirada às 20:00 ou antes, se der.' }),
  mk({ data: '2026-12-12', horario: '12:00', tipo: 'MONTAGEM', cliente: 'VIAPREV ASSESSORIA E CONSULTORIA ADMINISTRATIVA (ANDRÉA)', brinquedo: 'FUTEBOL BRASIL (SACO ROXO) + CAMA ELÁSTICA GRANDE (SACO DE MOLAS GRANDE)', telefone: '19 99146-5328', endereco: VIAPREV, observacoes: `Chegar antes das 13:00. ${DET} Evento 18:00/19:00; a cliente precisa entregar a chácara às 19:30.` }),
  mk({ data: '2026-12-12', horario: 'Após a montagem', hc: '13:00', tipo: 'LOGISTICA', cliente: 'Almoço', observacoes: 'Pausa para o almoço depois da montagem das 12:00.' }),
  mk({ data: '2026-12-12', horario: '16:00', tipo: 'RETIRADA', cliente: 'CDL SUSTENTABILIDADE E ENGENHARIA AMBIENTAL LTDA (SARA)', brinquedo: 'FUTEBOL DE SABÃO AZUL E LARANJA + MINI COM PISCINA + CAMA MÉDIA', telefone: '11 91939-8407', endereco: 'CHÁCARA COISA LINDA - CONDOMÍNIO BOSQUES DE NOTRE DAME, CAMINHO HUM, LOTE 29, CAMPINAS/SP (próximo ao Entreverdes)', observacoes: 'Chegar às 15:30 e já ir começando a retirada se não tiver ninguém usando um dos brinquedos; se todos estiverem em uso, ir retirando a mangueira e guardando os detergentes usados e novos.' }),
  mk({ data: '2026-12-12', horario: '18:00', tipo: 'RETIRADA', cliente: 'VIAPREV ASSESSORIA E CONSULTORIA ADMINISTRATIVA (ANDRÉA)', brinquedo: 'FUTEBOL BRASIL (SACO ROXO) + CAMA ELÁSTICA GRANDE', telefone: '19 99146-5328', endereco: VIAPREV, observacoes: 'A cliente precisa entregar a chácara às 19:30. Em seguida: deixar o ajudante na portaria do Clube Atlético Valinhense, retirar o Leão e a cama elástica (Paulo) e ir deixar o mini tobogã, as bolinhas e as camas elásticas na casa do Matheus. Deixar os futebóis de sabão no carro para domingo. Lembrar de pegar 20 detergentes, 2 bolas, 2 banquinhos, 3 mangueiras, motores, extensões etc.' }),
  mk({ data: '2026-12-12', horario: '20:00 ou antes', hc: '20:00', tipo: 'RETIRADA', cliente: 'PAULO GABRIEL LATANCIA', brinquedo: 'CAMA MÉDIA + LEÃO', telefone: '19 99223-6326', endereco: PAULO, observacoes: 'A festa vai acabar às 17:00: retirar às 20:00 ou antes, se der. Local: quiosque Bambuzal 1.' }),
  // ---------- DOMINGO 13/12 ----------
  mk({ data: '2026-12-13', horario: '07:30', tipo: 'LOGISTICA', cliente: 'Saída da casa do Gabriel', observacoes: 'Distância: 40/45 minutos.' }),
  mk({ data: '2026-12-13', horario: '08:15', tipo: 'MONTAGEM', cliente: 'NÚCLEO DAS EMPRESAS JUNIORES DA REGIÃO CAMPINAS (GUILHERME)', brinquedo: 'FUTEBOL BRASIL (CAPA ROXA)', telefone: '13 99790-2413', endereco: NUCLEO, observacoes: `${DET} 27 minutos de distância. Evento até 18:00.` }),
  mk({ data: '2026-12-13', horario: '09:30/10:30', hc: '09:30', tipo: 'MONTAGEM', cliente: 'POLIANA APARECIDA DE ALMEIDA', brinquedo: 'FUTEBOL DE SABÃO 10 X 5 AZUL E LARANJA (CAPA AZUL)', telefone: '19 99920-5852', endereco: POLIANA, observacoes: `${DET} 30 minutos de distância. Retirada às 17:00.` }),
  mk({ data: '2026-12-13', horario: 'Antes das 12:30', hc: '12:00', tipo: 'MONTAGEM', cliente: 'MARIANA LUISA GHIRALDELLI', brinquedo: 'JACARÉ ANTIGO (CAPA PRETA)', telefone: '19 98443-0149', endereco: MARIANA, observacoes: 'Retirada após as 18:00.' }),
  mk({ data: '2026-12-13', horario: '15:00', tipo: 'RETIRADA', cliente: 'MONIQUE CANTARINO BARREIROS', brinquedo: 'JACARÉ', telefone: '11 96328-6550', endereco: MONIQUE, observacoes: 'Descarregar em casa. Chegar 20 minutos mais cedo; se não estiver em uso, já retirar.' }),
  mk({ data: '2026-12-13', horario: '17:00', tipo: 'RETIRADA', cliente: 'POLIANA APARECIDA DE ALMEIDA', brinquedo: 'FUTEBOL DE SABÃO 10 X 5 AZUL E LARANJA (CAPA AZUL)', telefone: '19 99920-5852', endereco: POLIANA, observacoes: `${DET} 27 minutos de distância.` }),
  mk({ data: '2026-12-13', horario: '18:00', tipo: 'RETIRADA', cliente: 'NÚCLEO DAS EMPRESAS JUNIORES DA REGIÃO CAMPINAS (GUILHERME)', brinquedo: 'FUTEBOL BRASIL (CAPA ROXA)', telefone: '13 99790-2413', endereco: NUCLEO, observacoes: `${DET} 1 hora de distância.` }),
  mk({ data: '2026-12-13', horario: 'Após as 18:00', hc: '18:30', tipo: 'RETIRADA', cliente: 'MARIANA LUISA GHIRALDELLI', brinquedo: 'JACARÉ ANTIGO (CAPA PRETA)', telefone: '19 98443-0149', endereco: MARIANA }),
];
