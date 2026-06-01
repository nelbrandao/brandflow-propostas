"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { dashboardResumo } from "@/lib/api";
import { ArrowLeft, TrendingUp, CheckCircle, XCircle, Clock, RefreshCw, FileText } from "lucide-react";
import toast from "react-hot-toast";

const pct = (v: number, total: number) =>
  total > 0 ? ((v / total) * 100).toFixed(1) : "0.0";

function BarraHorizontal({ valor, total, cor, label, count }: {
  valor: number; total: number; cor: string; label: string; count: number;
}) {
  const pctVal = total > 0 ? (valor / total) * 100 : 0;
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">{count} proposta{count !== 1 ? "s" : ""}</span>
          <span className="text-sm font-bold text-gray-900 w-12 text-right">{pctVal.toFixed(1)}%</span>
        </div>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-3">
        <div
          className={`${cor} h-3 rounded-full transition-all duration-700`}
          style={{ width: `${pctVal}%` }}
        />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [dados, setDados] = useState<any>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    dashboardResumo()
      .then(r => setDados(r.data))
      .catch(() => toast.error("Erro ao carregar dados"))
      .finally(() => setCarregando(false));
  }, []);

  if (carregando) return (
    <div className="p-6 max-w-4xl mx-auto space-y-4 animate-pulse">
      {[1,2,3].map(i => <div key={i} className="h-32 bg-brand-50 rounded-2xl" />)}
    </div>
  );

  const conv = dados?.conversao || {};
  const total = dados?.total || 0;
  const totalDecididas = conv.total_decididas || 0;
  const comRevisao = conv.com_revisao || 0;
  const pctRevisao = total > 0 ? ((comRevisao / total) * 100).toFixed(1) : "0.0";
  const pctFechamento = conv.taxa_fechamento || 0;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => router.back()}
          className="p-1.5 hover:bg-brand-300/30 rounded-lg transition-colors">
          <ArrowLeft size={18} className="text-brand-700" />
        </button>
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-0.5">
            BrandFlow Propostas
          </p>
          <h1 className="text-xl font-bold text-brand-900">Análise de Conversão</h1>
        </div>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total de Propostas", valor: total, icon: FileText, cor: "bg-brand-700" },
          { label: "Taxa de Fechamento", valor: `${pctFechamento}%`, icon: TrendingUp, cor: "bg-green-600",
            sub: "aceitas vs decididas" },
          { label: "Propostas Aceitas", valor: conv.aceitas || 0, icon: CheckCircle, cor: "bg-green-500" },
          { label: "Com Revisão", valor: `${pctRevisao}%`, icon: RefreshCw, cor: "bg-amber-500",
            sub: `${comRevisao} precisaram de +1 versão` },
        ].map(card => (
          <div key={card.label} className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-5">
            <div className={`${card.cor} w-9 h-9 rounded-xl flex items-center justify-center mb-3`}>
              <card.icon size={17} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-brand-900">{card.valor}</p>
            <p className="text-xs text-gray-500 mt-0.5">{card.label}</p>
            {(card as any).sub && (
              <p className="text-[10px] text-gray-400 mt-0.5">{(card as any).sub}</p>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Funil de resultados */}
        <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-6">
          <h2 className="font-bold text-brand-900 text-sm mb-1">Resultados das Propostas</h2>
          <p className="text-xs text-gray-400 mb-6">
            Distribuição de {total} proposta{total !== 1 ? "s" : ""} por resultado
          </p>

          <BarraHorizontal
            valor={conv.aceitas || 0} total={total} count={conv.aceitas || 0}
            label="Aceitas (contratos fechados)" cor="bg-green-500"
          />
          <BarraHorizontal
            valor={conv.em_andamento || 0} total={total} count={conv.em_andamento || 0}
            label="Em andamento" cor="bg-blue-500"
          />
          <BarraHorizontal
            valor={conv.recusadas || 0} total={total} count={conv.recusadas || 0}
            label="Recusadas" cor="bg-red-400"
          />
          <BarraHorizontal
            valor={conv.canceladas || 0} total={total} count={conv.canceladas || 0}
            label="Canceladas" cor="bg-gray-400"
          />
          <BarraHorizontal
            valor={conv.arquivadas || 0} total={total} count={conv.arquivadas || 0}
            label="Arquivadas" cor="bg-slate-300"
          />
        </div>

        {/* Taxa de fechamento vs revisão */}
        <div className="space-y-5">

          {/* Funil de conversão */}
          <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-6">
            <h2 className="font-bold text-brand-900 text-sm mb-1">Funil de Conversão</h2>
            <p className="text-xs text-gray-400 mb-5">
              Das propostas com resultado definido ({totalDecididas})
            </p>
            <BarraHorizontal
              valor={conv.aceitas || 0} total={totalDecididas} count={conv.aceitas || 0}
              label="Fecharam contrato" cor="bg-green-500"
            />
            <BarraHorizontal
              valor={conv.recusadas || 0} total={totalDecididas} count={conv.recusadas || 0}
              label="Não fecharam" cor="bg-red-400"
            />
            <BarraHorizontal
              valor={conv.canceladas || 0} total={totalDecididas} count={conv.canceladas || 0}
              label="Canceladas" cor="bg-gray-400"
            />
            {totalDecididas === 0 && (
              <p className="text-xs text-gray-400 text-center py-4">
                Nenhuma proposta finalizada ainda
              </p>
            )}
          </div>

          {/* Revisões */}
          <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-6">
            <h2 className="font-bold text-brand-900 text-sm mb-1">Propostas com Revisão</h2>
            <p className="text-xs text-gray-400 mb-5">
              Propostas que precisaram de mais de 1 versão
            </p>
            <BarraHorizontal
              valor={comRevisao} total={total} count={comRevisao}
              label="Precisaram de revisão" cor="bg-amber-500"
            />
            <BarraHorizontal
              valor={total - comRevisao} total={total} count={total - comRevisao}
              label="Aprovadas na 1ª versão" cor="bg-brand-700"
            />
            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3">
              <p className="text-xs text-amber-700">
                {comRevisao === 0
                  ? "Todas as propostas foram aprovadas na primeira versão."
                  : `${pctRevisao}% das propostas precisaram de ajustes antes do aceite.`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Status detalhado */}
      <div className="mt-5 bg-white rounded-2xl border border-brand-300/30 shadow-sm p-6">
        <h2 className="font-bold text-brand-900 text-sm mb-5">Distribuição Completa por Status</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {Object.entries(dados?.por_status || {}).map(([status, count]: [string, any]) => {
            const LABELS: Record<string, { label: string; cor: string }> = {
              rascunho:             { label: "Rascunho",           cor: "bg-gray-100 text-gray-600" },
              em_revisao:           { label: "Em Revisão",         cor: "bg-amber-100 text-amber-700" },
              aprovada:             { label: "Aprovada",           cor: "bg-blue-100 text-blue-700" },
              enviada_cliente:      { label: "Enviada",            cor: "bg-indigo-100 text-indigo-700" },
              visualizada:          { label: "Visualizada",        cor: "bg-purple-100 text-purple-700" },
              aceita:               { label: "Aceita",             cor: "bg-green-100 text-green-700" },
              adequacao_solicitada: { label: "Adequação",          cor: "bg-orange-100 text-orange-700" },
              adequada_reenviada:   { label: "Reenviada",          cor: "bg-cyan-100 text-cyan-700" },
              recusada:             { label: "Recusada",           cor: "bg-red-100 text-red-700" },
              cancelada:            { label: "Cancelada",          cor: "bg-slate-100 text-slate-500" },
              arquivada:            { label: "Arquivada",          cor: "bg-slate-100 text-slate-400" },
            };
            const cfg = LABELS[status] || { label: status, cor: "bg-gray-100 text-gray-600" };
            const pctVal = total > 0 ? ((count / total) * 100).toFixed(1) : "0";
            return (
              <div key={status}
                onClick={() => router.push(`/propostas?status=${status}`)}
                className="border border-brand-300/30 rounded-xl p-3 cursor-pointer hover:border-brand-700 hover:bg-brand-50 transition-all">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.cor}`}>
                    {cfg.label}
                  </span>
                  <span className="text-xs text-gray-400">{pctVal}%</span>
                </div>
                <p className="text-xl font-bold text-brand-900">{count}</p>
                <p className="text-[10px] text-gray-400">proposta{count !== 1 ? "s" : ""}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
