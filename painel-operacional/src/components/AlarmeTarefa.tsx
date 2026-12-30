'use client';

import { useState } from 'react';
import { Task } from '@/lib/types';

const ANTECEDENCIAS = [15, 30, 60, 90, 120];

function horaMinuto(hhmm: string): [number, number] | null {
  const m = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** Cria um alarme no relógio (Android) ou um lembrete no calendário (qualquer celular) um tempo antes da tarefa. */
export default function AlarmeTarefa({ task }: { task: Task }) {
  const [antes, setAntes] = useState(60);
  const hm = horaMinuto(task.horarioComparacao);
  if (!hm || task.status === 'CONCLUIDA') return null;

  const ehAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  const titulo = `${task.tipo === 'RETIRADA' ? 'Retirada' : task.tipo === 'MONTAGEM' ? 'Montagem' : 'Tarefa'}: ${task.cliente}`;

  function criarAlarme() {
    const total = (((hm![0] * 60 + hm![1] - antes) % 1440) + 1440) % 1440;
    const msg = titulo.replace(/[;=#]/g, ' ');
    window.location.href =
      `intent:#Intent;action=android.intent.action.SET_ALARM;` +
      `i.android.intent.extra.alarm.HOUR=${Math.floor(total / 60)};` +
      `i.android.intent.extra.alarm.MINUTES=${total % 60};` +
      `S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(msg)};end`;
  }

  function baixarLembrete() {
    const [y, mo, d] = task.data.split('-');
    const inicio = `${y}${mo}${d}T${String(hm![0]).padStart(2, '0')}${String(hm![1]).padStart(2, '0')}00`;
    const esc = (t: string) => t.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Painel de Locacao//PT',
      'BEGIN:VEVENT',
      `UID:${task.id}@painel`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART:${inicio}`,
      'DURATION:PT1H',
      `SUMMARY:${esc(titulo)}`,
      `LOCATION:${esc(task.endereco ?? '')}`,
      `DESCRIPTION:${esc([task.brinquedo, task.telefone, task.observacoes].filter(Boolean).join('\n'))}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(titulo)}`,
      `TRIGGER:-PT${antes}M`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tarefa.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-bold uppercase tracking-wide text-slate-400">Despertador</span>
      <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-800 px-3 py-2 text-sm text-slate-200">
        Avisar antes da tarefa
        <select
          value={antes}
          onChange={(e) => setAntes(Number(e.target.value))}
          className="rounded-lg bg-slate-900 px-2 py-1 text-sm text-slate-100"
        >
          {ANTECEDENCIAS.map((m) => (
            <option key={m} value={m}>
              {m >= 60 ? `${m / 60} h` : `${m} min`}
            </option>
          ))}
        </select>
      </label>
      {ehAndroid && (
        <button onClick={criarAlarme} className="rounded-xl bg-amber-600 px-4 py-3 text-sm font-semibold text-white">
          ⏰ CRIAR ALARME NO RELÓGIO
        </button>
      )}
      <button onClick={baixarLembrete} className="rounded-xl bg-slate-700 px-4 py-3 text-sm font-semibold text-slate-100">
        📅 ADICIONAR AO CALENDÁRIO COM ALARME
      </button>
    </div>
  );
}
