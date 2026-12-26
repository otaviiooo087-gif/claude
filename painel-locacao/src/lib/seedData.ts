import { Task } from './types';

/**
 * Tarefas de EXEMPLO (dados fictícios) mostradas só no modo demonstração, quando o app roda sem Firebase.
 * Servem para apresentar o sistema a um cliente novo.
 */
function checklist(items: string[]) {
  return items.map((texto, i) => ({ id: `c${i}`, texto, marcado: false }));
}

function dia(deslocamento: number): string {
  const d = new Date();
  d.setDate(d.getDate() + deslocamento);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const INITIAL_TASKS: Omit<Task, 'status' | 'createdAt'>[] = [
  {
    id: 'demo-1',
    data: dia(0),
    horario: '09:00',
    horarioComparacao: '09:00',
    tipo: 'MONTAGEM',
    cliente: 'Maria Exemplo',
    telefone: '11 90000-0001',
    endereco: 'Rua das Flores, 100, Centro',
    cidade: 'Sua cidade',
    brinquedo: 'Cama elástica',
    valor: 300,
    observacoes: 'Exemplo de montagem. Cobrar o valor restante na chegada.',
    checklist: checklist(['Estrutura', 'Rede de proteção', 'Molas', 'Escada']),
    ordem: 1,
  },
  {
    id: 'demo-2',
    data: dia(0),
    horario: '14:00',
    horarioComparacao: '14:00',
    tipo: 'MONTAGEM',
    cliente: 'João Exemplo',
    telefone: '11 90000-0002',
    endereco: 'Avenida Central, 250, Jardim Primavera',
    cidade: 'Sua cidade',
    brinquedo: 'Piscina de bolinhas',
    valor: 180,
    checklist: checklist(['Piscina', 'Bolinhas', 'Tapete']),
    ordem: 2,
  },
  {
    id: 'demo-3',
    data: dia(0),
    horario: '18:00',
    horarioComparacao: '18:00',
    tipo: 'RETIRADA',
    cliente: 'Maria Exemplo',
    telefone: '11 90000-0001',
    endereco: 'Rua das Flores, 100, Centro',
    cidade: 'Sua cidade',
    brinquedo: 'Cama elástica',
    checklist: checklist(['Estrutura', 'Rede de proteção', 'Molas', 'Escada']),
    ordem: 3,
  },
];
