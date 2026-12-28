import { Task } from './types';

/** Quantidade de detergentes a deixar: campo próprio da tarefa ou, nas antigas, o número citado nas observações. */
export function detergentesDe(t: Pick<Task, 'detergentes' | 'observacoes'>): number | undefined {
  if (t.detergentes && t.detergentes > 0) return t.detergentes;
  const m = (t.observacoes ?? '').match(/(\d+)\s*detergentes?/i);
  return m ? Number(m[1]) : undefined;
}
