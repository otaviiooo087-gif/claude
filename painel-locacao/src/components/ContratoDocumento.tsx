import { ContratoPublico } from '@/lib/contratoPublico';
import { CLAUSULAS_PADRAO } from '@/lib/contratoClausulas';
import { MARCA } from '@/lib/marca';
import { formatCurrency } from '@/lib/format';

const dataBR = (iso: string) => iso.split('-').reverse().join('/');

/**
 * Contrato de locação preenchido, em folha A4. Os dados da empresa vêm da marca configurada e as
 * cláusulas do texto que o admin definiu em Configurações (ou do modelo padrão).
 */
export default function ContratoDocumento({ c }: { c: ContratoPublico }) {
  const clausulas = (c.clausulas?.trim() || CLAUSULAS_PADRAO).split(/\n\s*\n/).filter(Boolean);
  const chavePix = c.chavePix || MARCA.chavePix;

  return (
    <article
      className="mx-auto w-full bg-white p-5 text-[11px] leading-snug text-black"
      style={{ fontFamily: '"Times New Roman", "Liberation Serif", Times, serif', border: '2px solid #000' }}
      aria-label="Contrato de locação"
    >
      <header className="flex items-start gap-3 border-b-2 border-black pb-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MARCA.logoUrl} alt="" className="h-16 w-auto shrink-0 object-contain" />
        <div className="min-w-0 flex-1 text-center">
          <h1 className="text-sm font-bold uppercase tracking-wide">Contrato para locação</h1>
          <p className="font-semibold uppercase">{MARCA.razaoSocial}</p>
          <p>
            {MARCA.nome !== MARCA.razaoSocial && <>Nome fantasia: {MARCA.nome} · </>}
            {MARCA.cnpj && <>CNPJ: {MARCA.cnpj}</>}
          </p>
          <p>{[MARCA.site, MARCA.email, MARCA.telefone].filter(Boolean).join(' · ')}</p>
        </div>
      </header>

      <section className="mt-2 grid gap-1">
        <Linha rotulo="Nome do contratante" valor={c.cliente} />
        <Linha rotulo="CPF/CNPJ" valor={c.cpf} />
        <Linha rotulo="Endereço" valor={c.endereco} />
        <Linha rotulo="Telefone" valor={c.telefone} />
      </section>

      <table className="mt-2 w-full border-collapse border-2 border-black">
        <thead>
          <tr>
            <th className="border-2 border-black p-1 text-center font-bold">DESCRIÇÃO DO ITEM</th>
            <th className="w-1/4 border-2 border-black p-1 text-center font-bold">PESO SUPORTADO</th>
          </tr>
        </thead>
        <tbody>
          {(c.itens.length ? c.itens : [{ nome: '', peso: '' }]).map((i, idx) => (
            <tr key={idx}>
              <td className="border-2 border-black p-1 text-center">{i.nome}</td>
              <td className="border-2 border-black p-1 text-center">{i.peso}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-2 grid gap-2 text-[10px] text-justify">
        {clausulas.map((t, idx) => (
          <p key={idx} className="whitespace-pre-line border-2 border-black p-1.5">
            {t}
          </p>
        ))}
      </section>

      <section className="mt-2 grid grid-cols-[1fr_auto] gap-x-3 border-2 border-black p-1.5">
        <div>
          <p className="font-semibold underline">POR ESTAREM DE ACORDO, SEGUE O CONTRATO:</p>
          {chavePix && <p className="mt-2 font-semibold text-red-600 underline">CHAVE PIX {MARCA.nome.toUpperCase()}: {chavePix}</p>}
        </div>
        <dl className="grid grid-cols-[auto_7.5rem] items-center gap-x-2 gap-y-0.5 text-right">
          <Campo rotulo="DATA DA LOCAÇÃO" valor={c.dataEvento ? dataBR(c.dataEvento) : ''} />
          <Campo rotulo="HORÁRIO DE INÍCIO DA MONTAGEM" valor={c.horarioInicio} />
          <Campo rotulo="HORÁRIO DO TÉRMINO" valor={c.horarioTermino} />
          <Campo rotulo="VALOR TOTAL ACORDADO" valor={formatCurrency(c.valorTotal)} />
          <Campo rotulo="VALOR DO SINAL" valor={formatCurrency(c.valorSinal)} />
        </dl>
      </section>

      <footer className="mt-3 grid grid-cols-2 gap-6 text-center">
        <div>
          <div className="flex h-12 items-end justify-center border-b border-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.assinatura && <img src={c.assinatura.imagem} alt="Assinatura do cliente" className="max-h-12 object-contain" />}
          </div>
          <p className="mt-0.5 uppercase">Assinatura do cliente</p>
        </div>
        <div>
          <div className="h-12 border-b border-black" />
          <p className="mt-0.5 uppercase">Assinatura {MARCA.nome}</p>
        </div>
      </footer>
    </article>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor?: string }) {
  return (
    <p className="border-b border-black/40 pb-0.5">
      <span className="font-bold uppercase">{rotulo}:</span> {valor || ''}
    </p>
  );
}

function Campo({ rotulo, valor }: { rotulo: string; valor?: string }) {
  return (
    <>
      <dt className="font-semibold">{rotulo}:</dt>
      <dd className="border-2 border-black px-1 py-0.5 text-center">{valor || '\u00a0'}</dd>
    </>
  );
}
