'use client';

import { useEffect, useMemo, useState } from 'react';
import { MARCA } from '@/lib/marca';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Contrato } from '@/lib/contracts';
import { Configuracoes, ouvirConfiguracoes } from '@/lib/configuracoes';
import { montarPayloadPix } from '@/lib/pix';
import { formatCurrency } from '@/lib/format';

type Opcao = 'sinal' | 'chegada' | 'total' | 'outro';

interface Props {
  contrato: Contrato;
  onFechar: () => void;
}

export default function CobrancaPixModal({ contrato, onFechar }: Props) {
  const [config, setConfig] = useState<Configuracoes | null>(null);
  const [opcao, setOpcao] = useState<Opcao>('sinal');
  const [valorCustom, setValorCustom] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => ouvirConfiguracoes(setConfig), []);

  const valor = useMemo(() => {
    if (opcao === 'sinal') return contrato.valorSinal;
    if (opcao === 'chegada') return contrato.valorChegada;
    if (opcao === 'total') return contrato.valorSinal + contrato.valorChegada;
    return parseFloat(valorCustom.replace(',', '.')) || 0;
  }, [opcao, valorCustom, contrato]);

  const payload = useMemo(() => {
    if (!config?.chavePix || valor <= 0) return null;
    return montarPayloadPix({
      chave: config.chavePix,
      nomeRecebedor: config.nomeRecebedorPix || MARCA.nome,
      cidadeRecebedor: config.cidadeRecebedorPix || MARCA.cidade,
      valor,
      identificador: contrato.id,
    });
  }, [config, valor, contrato.id]);

  useEffect(() => {
    setCopiado(false);
    if (!payload) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(payload, { width: 260, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [payload]);

  async function copiar() {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[4000] flex items-end bg-black/60" onClick={onFechar}>
      <div
        className="mx-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-slate-900 p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-50">Cobrar via Pix — {contrato.cliente}</h2>
          <button onClick={onFechar} className="p-1 text-xl text-slate-400">
            ×
          </button>
        </div>

        {!config?.chavePix ? (
          <div className="flex flex-col gap-3 rounded-xl bg-amber-500/10 p-4 text-sm text-amber-300">
            <p>Nenhuma chave Pix configurada ainda.</p>
            <Link href="/admin/configuracoes" className="font-semibold underline" onClick={onFechar}>
              Ir para Configurações
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <BotaoOpcao ativo={opcao === 'sinal'} onClick={() => setOpcao('sinal')}>
                Sinal · {formatCurrency(contrato.valorSinal)}
              </BotaoOpcao>
              <BotaoOpcao ativo={opcao === 'chegada'} onClick={() => setOpcao('chegada')}>
                Na chegada · {formatCurrency(contrato.valorChegada)}
              </BotaoOpcao>
              <BotaoOpcao ativo={opcao === 'total'} onClick={() => setOpcao('total')}>
                Total · {formatCurrency(contrato.valorSinal + contrato.valorChegada)}
              </BotaoOpcao>
              <BotaoOpcao ativo={opcao === 'outro'} onClick={() => setOpcao('outro')}>
                Outro valor
              </BotaoOpcao>
            </div>

            {opcao === 'outro' && (
              <input
                value={valorCustom}
                onChange={(e) => setValorCustom(e.target.value)}
                inputMode="decimal"
                placeholder="Valor em R$"
                className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none ring-1 ring-slate-700"
              />
            )}

            {valor > 0 && qrDataUrl && (
              <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrDataUrl} alt="QR Code Pix" className="h-64 w-64" />
                <span className="text-lg font-bold text-slate-900">{formatCurrency(valor)}</span>
              </div>
            )}

            {payload && (
              <div className="flex flex-col gap-2">
                <textarea
                  readOnly
                  value={payload}
                  rows={3}
                  className="w-full resize-none rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-300 outline-none ring-1 ring-slate-700"
                  onFocus={(e) => e.target.select()}
                />
                <button
                  onClick={copiar}
                  className="rounded-xl bg-brand-500 py-3 text-sm font-bold text-white"
                >
                  {copiado ? 'Código copiado!' : 'Copiar código Pix'}
                </button>
              </div>
            )}

            {valor <= 0 && opcao === 'outro' && (
              <p className="text-center text-xs text-slate-500">Digite um valor maior que zero.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function BotaoOpcao({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
        ativo ? 'bg-brand-500 text-white' : 'bg-slate-800 text-slate-300'
      }`}
    >
      {children}
    </button>
  );
}
