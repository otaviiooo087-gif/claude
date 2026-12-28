import { Task } from '@/lib/types';
import { detergentesDe } from '@/lib/detergente';

/** Lembrete destacado da quantidade de detergentes. `compacto` vira uma etiqueta para os cards da lista. */
export default function DetergenteAviso({ task, compacto }: { task: Pick<Task, 'detergentes' | 'observacoes'>; compacto?: boolean }) {
  const n = detergentesDe(task);
  if (!n) return null;
  if (compacto) {
    return (
      <span className="mt-1 inline-block rounded-full bg-yellow-400/20 px-2 py-0.5 text-[11px] font-bold text-yellow-300">
        🧴 {n} detergentes
      </span>
    );
  }
  return (
    <div className="rounded-xl border-2 border-yellow-400 bg-yellow-400/10 p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-yellow-300">Não esqueça</p>
      <p className="text-lg font-extrabold text-yellow-100">🧴 Levar e deixar {n} detergentes neutros</p>
      <p className="text-xs text-yellow-200/80">Mais a bola de futebol (e a mangueira, se necessário).</p>
    </div>
  );
}
