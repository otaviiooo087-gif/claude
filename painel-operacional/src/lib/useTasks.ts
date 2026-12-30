'use client';

import { useCallback, useEffect, useState } from 'react';
import { getAllTasks, putManyTasks, putTask, deleteTask, getState, setState } from './db';
import { INITIAL_TASKS } from './seedData';
import { Task, TaskStatus, STATUS_ORDER } from './types';
import { todayISO } from './format';
import { firebaseConfigured } from './firebase';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDateState] = useState<string>(todayISO());

  const reload = useCallback(async () => {
    const all = await getAllTasks();
    // Dentro de cada dia, sempre pela hora (editar o horário de uma tarefa já a coloca no lugar certo);
    // na mesma hora, vale a ordem em que foram cadastradas.
    const hora = (t: Task) => (t.horarioComparacao || '23:59').padStart(5, '0');
    all.sort((a, b) => a.data.localeCompare(b.data) || hora(a).localeCompare(hora(b)) || a.ordem - b.ordem);
    setTasks(all);
    return all;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        let existing = await reload();
        // Remove cópias idênticas (mesmo dia, horário, tipo e cliente) criadas por importações repetidas,
        // mantendo a que tem mais andamento.
        const peso = (t: Task) => STATUS_ORDER.indexOf(t.status) * 10 + t.checklist.filter((c) => c.marcado).length;
        const vistos = new Map<string, Task>();
        const sobrando: string[] = [];
        for (const t of existing) {
          // Mesmo dia + mesmo tipo + as duas primeiras palavras do cliente (pega cópias com horário
          // ou nome ligeiramente diferente, ex: nome com CPF colado).
          const nome = t.cliente.trim().toUpperCase().split(/\s+/).slice(0, 2).join(' ');
          const chave = [t.data, t.tipo, nome].join('|');
          const outro = vistos.get(chave);
          if (!outro) vistos.set(chave, t);
          // Com o mesmo andamento, vale a versão mais nova (a que foi carregada por último).
          else if (peso(t) > peso(outro) || (peso(t) === peso(outro) && t.createdAt > outro.createdAt)) {
            sobrando.push(outro.id);
            vistos.set(chave, t);
          } else sobrando.push(t.id);
        }
        if (sobrando.length > 0) {
          for (const id of sobrando) await deleteTask(id);
          existing = await reload();
        }
        const existingIds = new Set(existing.map((t) => t.id));
        // Com login (Firebase), cada pessoa só vê o que foi atribuído a ela: não semeia a agenda de exemplo.
        const faltando = firebaseConfigured ? [] : INITIAL_TASKS.filter((t) => !existingIds.has(t.id));
        if (faltando.length > 0) {
          const seeded: Task[] = faltando.map((t) => ({
            ...t,
            status: 'PENDENTE' as TaskStatus,
            createdAt: Date.now(),
          }));
          await putManyTasks(seeded);
          await reload();
        }

        const savedDate = await getState<string>('selectedDate');
        if (savedDate) setSelectedDateState(savedDate);
      } catch (err) {
        // Nunca deixar a tela travada em "Carregando..." por um erro de
        // inicialização do IndexedDB: melhor mostrar o painel vazio do que
        // um spinner infinito.
        console.error('Falha ao inicializar dados locais:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [reload]);

  const selectDate = useCallback((iso: string) => {
    setSelectedDateState(iso);
    setState('selectedDate', iso);
  }, []);

  const toggleChecklistItem = useCallback(
    async (taskId: string, itemId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      const checklist = task.checklist.map((item) =>
        item.id === itemId ? { ...item, marcado: !item.marcado } : item
      );
      const updated = { ...task, checklist };
      await putTask(updated);
      await reload();
    },
    [tasks, reload]
  );

  const saveObservacaoAdicional = useCallback(
    async (taskId: string, texto: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      await putTask({ ...task, observacaoAdicional: texto });
      await reload();
    },
    [tasks, reload]
  );

  const confirmarPagamento = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      await putTask({ ...task, pagamentoConfirmado: true, pagamentoConfirmadoEm: Date.now() });
      await reload();
    },
    [tasks, reload]
  );

  const setStatus = useCallback(
    async (taskId: string, status: TaskStatus) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      const updated: Task = {
        ...task,
        status,
        statusHistorico: { ...task.statusHistorico, [status]: Date.now() },
        completedAt: status === 'CONCLUIDA' ? Date.now() : task.completedAt,
      };
      await putTask(updated);
      await reload();
    },
    [tasks, reload]
  );

  const advanceStatus = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      const idx = STATUS_ORDER.indexOf(task.status);
      const next = STATUS_ORDER[Math.min(idx + 1, STATUS_ORDER.length - 1)];
      await setStatus(taskId, next);
    },
    [tasks, setStatus]
  );

  const completeTask = useCallback(
    async (taskId: string) => {
      await setStatus(taskId, 'CONCLUIDA');
    },
    [setStatus]
  );

  const reopenTask = useCallback(
    async (taskId: string) => {
      await setStatus(taskId, 'PENDENTE');
    },
    [setStatus]
  );

  const excluirTasks = useCallback(
    async (ids: string[]) => {
      for (const id of ids) await deleteTask(id);
      await reload();
    },
    [reload]
  );

  const arquivarTask = useCallback(
    async (taskId: string, arquivar = true) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      await putTask({ ...task, arquivada: arquivar });
      await reload();
    },
    [tasks, reload]
  );

  const importTasks = useCallback(
    async (novas: Task[]) => {
      await putManyTasks(novas);
      await reload();
    },
    [reload]
  );

  const tasksForDate = tasks.filter((t) => t.data === selectedDate && !t.arquivada);
  const arquivadas = tasks.filter((t) => t.arquivada);
  const availableDates = Array.from(new Set(tasks.filter((t) => !t.arquivada).map((t) => t.data))).sort();

  return {
    tasks,
    tasksForDate,
    availableDates,
    loading,
    selectedDate,
    selectDate,
    toggleChecklistItem,
    saveObservacaoAdicional,
    confirmarPagamento,
    setStatus,
    advanceStatus,
    completeTask,
    reopenTask,
    arquivarTask,
    excluirTasks,
    arquivadas,
    importTasks,
  };
}
