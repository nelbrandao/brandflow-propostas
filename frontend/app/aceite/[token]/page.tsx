"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { consultarAceite, registrarAceite } from "@/lib/api";
import { CheckCircle, AlertCircle, FileText, Shield } from "lucide-react";

const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const fmt = (d: string) => d ? new Date(d + "T12:00").toLocaleDateString("pt-BR") : "—";

export default function AceitePage() {
  const { token } = useParams<{ token: string }>();
  const [dados, setDados] = useState<any>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aceito, setAceito] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [form, setForm] = useState({ nome: "", cpf_cnpj: "", confirmacao: false });

  useEffect(() => {
    consultarAceite(token)
      .then(r => setDados(r.data))
      .catch(e => setErro(e.response?.data?.detail || "Link inválido ou expirado."))
      .finally(() => setCarregando(false));
  }, [token]);

  const confirmarAceite = async () => {
    if (!form.nome.trim() || !form.confirmacao) return;
    setEnviando(true);
    try {
      await registrarAceite(token, {
        nome_aceitante: form.nome,
        cpf_cnpj_aceitante: form.cpf_cnpj || undefined,
        confirmacao: true,
      });
      setAceito(true);
    } catch (e: any) {
      setErro(e.response?.data?.detail || "Erro ao registrar aceite.");
    } finally { setEnviando(false); }
  };

  if (carregando) return (
    <div className="min-h-screen bg-brand-900 flex items-center justify-center">
      <p className="text-brand-300 text-sm">Carregando proposta...</p>
    </div>
  );

  if (erro) return (
    <div className="min-h-screen bg-brand-900 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center">
        <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
        <h2 className="font-bold text-brand-900 text-lg mb-2">Link Indisponível</h2>
        <p className="text-gray-500 text-sm">{erro}</p>
        <p className="text-gray-400 text-xs mt-4">
          Entre em contato com o escritório N.H. Brandão Advocacia.
        </p>
      </div>
    </div>
  );

  if (aceito) return (
    <div className="min-h-screen bg-brand-900 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center">
        <CheckCircle size={56} className="mx-auto text-green-500 mb-4" />
        <h2 className="font-bold text-brand-900 text-xl mb-2">Proposta Aceita</h2>
        <p className="text-gray-600 text-sm mb-4">
          Sua aceitação foi registrada com sucesso. O escritório N.H. Brandão Advocacia entrará em contato para os próximos passos.
        </p>
        <p className="text-gray-400 text-xs">
          Guarde este e-mail ou comprovante como referência.
        </p>
      </div>
    </div>
  );

  const p = dados?.proposta;
  const total = p?.pagamentos?.reduce((a: number, pg: any) => a + pg.valor, 0) || 0;

  return (
    <div className="min-h-screen bg-brand-900 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <img src="/logo-nhb-transparent.png" alt="NHB" className="h-14 mx-auto mb-4 object-contain"
            onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <h1 className="text-white text-xl font-bold">Proposta de Honorários</h1>
          <p className="text-brand-300 text-sm mt-1">N.H. Brandão Advocacia</p>
        </div>

        {/* Proposta */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden mb-6">
          {/* Cabeçalho da proposta */}
          <div className="bg-brand-900 px-6 py-5">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <p className="text-brand-300 text-xs uppercase tracking-wide mb-0.5">Proposta</p>
                <p className="text-white font-bold text-lg">{p?.numero} — Versão {p?.versao_atual}</p>
              </div>
              <div className="text-right">
                <p className="text-brand-300 text-xs">Válida até</p>
                <p className="text-white font-semibold text-sm">{fmt(p?.data_validade)}</p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-brand-700/50">
              <p className="text-brand-300 text-xs uppercase tracking-wide mb-0.5">Cliente</p>
              <p className="text-white font-semibold">{p?.cliente_nome}</p>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Resumo da demanda */}
            {p?.resumo_demanda && (
              <div>
                <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-2">Contexto</p>
                <p className="text-sm text-gray-700">{p.resumo_demanda}</p>
              </div>
            )}

            {/* Responsáveis */}
            {p?.responsaveis?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-2">Responsáveis</p>
                {p.responsaveis.map((r: any) => (
                  <p key={r.nome} className="text-sm text-gray-800">
                    {r.eh_principal ? "★ " : "• "}<strong>{r.nome}</strong> — {r.oab}
                  </p>
                ))}
              </div>
            )}

            {/* Serviços */}
            {p?.servicos?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-2">Serviços Propostos</p>
                {p.servicos.map((s: any, i: number) => (
                  <div key={i} className="mb-2">
                    <p className="text-sm font-semibold text-brand-900">{i + 1}. {s.nome_servico}</p>
                    {s.descricao && <p className="text-xs text-gray-600 mt-0.5">{s.descricao}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Pagamentos */}
            {p?.pagamentos?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-2">Condições de Honorários</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-brand-900 text-white">
                        <th className="px-3 py-2 text-left rounded-tl-lg">Nº</th>
                        <th className="px-3 py-2 text-left">Descrição</th>
                        <th className="px-3 py-2 text-right">Valor</th>
                        <th className="px-3 py-2 text-center rounded-tr-lg">Vencimento</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.pagamentos.map((pg: any, i: number) => (
                        <tr key={i} className={i % 2 === 0 ? "bg-brand-50" : "bg-white"}>
                          <td className="px-3 py-2">{pg.numero_parcela}</td>
                          <td className="px-3 py-2">{pg.descricao || "—"}</td>
                          <td className="px-3 py-2 text-right font-semibold">{brl(pg.valor)}</td>
                          <td className="px-3 py-2 text-center">{fmt(pg.data_vencimento)}</td>
                        </tr>
                      ))}
                      <tr className="bg-brand-900 text-white">
                        <td colSpan={2} className="px-3 py-2 font-bold rounded-bl-lg">Total</td>
                        <td className="px-3 py-2 font-bold text-right">{brl(total)}</td>
                        <td className="rounded-br-lg"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Êxito */}
            {p?.honorario_exito?.tem_exito && (
              <div className="bg-brand-50 rounded-xl p-4">
                <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-1">Honorários de Êxito</p>
                {p.honorario_exito.texto_personalizado ? (
                  <p className="text-sm text-gray-700 italic">{p.honorario_exito.texto_personalizado}</p>
                ) : (
                  <p className="text-sm text-gray-700">
                    Serão devidos honorários de êxito de <strong>{p.honorario_exito.percentual}%</strong>{" "}
                    sobre o proveito econômico obtido, devidos somente após o resultado efetivo.
                  </p>
                )}
              </div>
            )}

            {/* Observações */}
            {p?.observacoes_cliente && (
              <div>
                <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-1">Observações</p>
                <p className="text-sm text-gray-700">{p.observacoes_cliente}</p>
              </div>
            )}
          </div>
        </div>

        {/* Formulário de aceite */}
        <div className="bg-white rounded-2xl shadow-2xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <Shield size={22} className="text-brand-700 shrink-0" />
            <div>
              <h3 className="font-bold text-brand-900">Confirmar Aceite da Proposta</h3>
              <p className="text-xs text-gray-500">Ao aceitar, você confirma a leitura e concordância com as condições.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-900 mb-1">Seu nome completo *</label>
              <input type="text" value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))}
                placeholder="Nome conforme documento"
                className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-900 mb-1">CPF ou CNPJ (opcional)</label>
              <input type="text" value={form.cpf_cnpj} onChange={e => setForm(p => ({ ...p, cpf_cnpj: e.target.value }))}
                placeholder="000.000.000-00"
                className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700" />
            </div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={form.confirmacao}
                onChange={e => setForm(p => ({ ...p, confirmacao: e.target.checked }))}
                className="mt-1 rounded border-brand-300 text-brand-700" />
              <span className="text-sm text-gray-700">
                Confirmo que li e compreendi todas as condições desta proposta e manifesto meu aceite formal aos termos apresentados pelo escritório N.H. Brandão Advocacia.
              </span>
            </label>

            <button
              onClick={confirmarAceite}
              disabled={enviando || !form.nome.trim() || !form.confirmacao}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <CheckCircle size={18} />
              {enviando ? "Registrando aceite..." : "Aceitar Proposta Formalmente"}
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            Este aceite é registrado com data, hora e IP de acesso para fins de comprovação.
          </p>
        </div>

        <p className="text-center text-brand-300 text-xs mt-6 opacity-50">
          N.H. Brandão Advocacia · www.nhbadvocacia.com.br
        </p>
      </div>
    </div>
  );
}
