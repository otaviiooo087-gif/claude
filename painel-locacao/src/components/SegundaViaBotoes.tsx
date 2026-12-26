'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import ContratoDocumento from './ContratoDocumento';
import { ContratoPublico } from '@/lib/contratoPublico';

/** 2ª via do contrato: abre a impressão do aparelho só com o contrato (escolha "Salvar como PDF" para gerar o arquivo). */
export default function SegundaViaBotoes({ c }: { c: ContratoPublico }) {
  const [imprimindo, setImprimindo] = useState(false);

  useEffect(() => {
    if (!imprimindo) return;
    const fim = () => setImprimindo(false);
    window.addEventListener('afterprint', fim);
    const t = setTimeout(() => window.print(), 150);
    return () => {
      clearTimeout(t);
      window.removeEventListener('afterprint', fim);
    };
  }, [imprimindo]);

  return (
    <div>
      <button
        onClick={() => setImprimindo(true)}
        className="w-full rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-white"
      >
        🖨️ Imprimir / salvar PDF
      </button>
      {imprimindo &&
        createPortal(
          <div id="via-impressao">
            <ContratoDocumento c={c} />
          </div>,
          document.body
        )}
    </div>
  );
}
