"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { listarPropostas, dashboardResumo } from "@/lib/api";
import StatusBadge from "@/components/ui/StatusBadge";
import {
  FileText, Users, BookOpen, Plus, AlertTriangle,
  TrendingUp, CheckCircle, Clock, DollarSign,
  ChevronRight, ArrowUpRight,
} from "lucide-react";
import toast from "react-hot-toast";

const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const pct = (v: number) => `${v.toFixed(1)}%`;

const STATUS_PIPELINE = [
  { key: "rascunho",             label: "Rascunho",      cor: "bg-gray-300" },
  { key: "em_revisao",           label: "Em Revisão",    cor: "bg-amber-400" },
  { key: "aprovada",             label: "Aprovada",      cor: "bg-blue-400" },
  { key: "enviada_cliente",      label: "Enviada",       cor: "bg-indigo-500" },
  { key: "visualizada",          label: "Visualizada",   cor: "bg-purple-400" },
  { key: "adequacao_solicitada", label: "Adequação",     cor: "bg-orange-400" },
  { key: "aceita",               label: "Aceita",        cor: "bg-green-500" },
  { key: "recusada",             label: "Recusada",      cor: "bg-red-400" },
  { key: "arquivada",            label: "Arquivada",     cor: "bg-slate-300" },
];

export default function DashboardPage() {
  const router = useRouter();
  const [resumo, setResumo] = useState<any>(null);
  const [carregando, setCarregando] = useState(true);
  const [nomeUsuario, setNomeUsuario] = useState("");

  useEffect(() => {
    const u = localStorage.getItem("nhb_user");
    if (u) setNomeUsuario(JSON.parse(u).nome?.split(" ")[0] || "");
  }, []);

  useEffect(() => {
    dashboardResumo()
      .then(r => setResumo(r.data))
      .catch(() => toast.error("Erro ao carregar dashboard"))
      .finally(() => setCarregando(false));
  }, []);

  const st = resumo?.por_status || {};
  const totalPipeline = STATUS_PIPELINE
    .filter(s => !["aceita","recusada","arquivada","cancelada"].includes(s.key))
    .reduce((a, s) => a + (st[s.key] || 0), 0);

  if (carregando) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-brand-300/30 rounded-xl w-64" />
          <div className="grid grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-28 bg-brand-300/20 rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">

      {/* ── HEADER ──────────────────────────────────────────────────────────────── */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">
            BrandFlow Propostas
          </p>
          <h1 className="text-2xl font-bold text-brand-900">
            {nomeUsuario ? `Olá, ${nomeUsuario}.` : "Dashboard"}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">N.H. Brandão Advocacia</p>
        </div>
        <Link href="/propostas/nova"
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-sm">
          <Plus size={16} /> Nova Proposta
        </Link>
      </div>

      {/* ── ALERTAS ─────────────────────────────────────────────────────────────── */}
      {(resumo?.vencendo_em_3_dias > 0 || resumo?.expiradas > 0) && (
        <div className="flex flex-wrap gap-3">
          {resumo.expiradas > 0 && (
            <button onClick={() => router.push("/propostas")}
              className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-red-100 transition-all">
              <AlertTriangle size={15} />
              {resumo.expiradas} proposta{resumo.expiradas > 1 ? "s" : ""} expirada{resumo.expiradas > 1 ? "s" : ""}
            </button>
          )}
          {resumo.vencendo_em_3_dias > 0 && (
            <button onClick={() => router.push("/propostas")}
              className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-amber-100 transition-all">
              <Clock size={15} />
              {resumo.vencendo_em_3_dias} proposta{resumo.vencendo_em_3_dias > 1 ? "s" : ""} vencendo em 3 dias
            </button>
          )}
        </div>
      )}

      {/* ── KPI CARDS ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total de Propostas",
            valor: resumo?.total || 0,
            sub: `${totalPipeline} em andamento`,
            icon: FileText,
            cor: "from-brand-900 to-brand-700",
            textCor: "text-white",
            rota: "/propostas",
          },
          {
            label: "Valor em Pipeline",
            valor: brl(resumo?.valor_pipeline || 0),
            sub: "Propostas ativas",
            icon: TrendingUp,
            cor: "from-blue-700 to-blue-500",
            textCor: "text-white",
            rota: "/propostas",
          },
          {
            label: "Contratos Fechados",
            valor: brl(resumo?.valor_aceito || 0),
            sub: `${st.aceita || 0} proposta${(st.aceita || 0) !== 1 ? "s" : ""} aceita${(st.aceita || 0) !== 1 ? "s" : ""}`,
            icon: CheckCircle,
            cor: "from-green-700 to-green-500",
            textCor: "text-white",
            rota: "/propostas?status=aceita",
          },
          {
            label: "Taxa de Conversão",
            valor: pct(resumo?.taxa_conversao || 0),
            sub: "Aceitas vs recusadas · clique para análise completa",
            icon: DollarSign,
            cor: "from-indigo-700 to-indigo-500",
            textCor: "text-white",
            rota: "/analytics",
          },
        ].map(card => (
          <div key={card.label}
            onClick={() => router.push((card as any).rota || "/propostas")}
            className={`bg-gradient-to-br ${card.cor} rounded-2xl p-5 shadow-sm cursor-pointer hover:opacity-90 transition-opacity`}>
            <div className="flex items-start justify-between mb-3">
              <div className="bg-white/20 p-2 rounded-lg">
                <card.icon size={18} className={card.textCor} />
              </div>
              <ChevronRight size={14} className="text-white/60" />
            </div>
            <p className={`text-2xl font-bold ${card.textCor} mb-0.5`}>{card.valor}</p>
            <p className={`text-xs ${card.textCor} opacity-70`}>{card.label}</p>
            <p className={`text-[10px] ${card.textCor} opacity-50 mt-0.5`}>{card.sub}</p>
          </div>
        ))}
      </div>

      {/* ── PIPELINE VISUAL ──────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-brand-900 text-sm">Pipeline de Propostas</h2>
          <Link href="/propostas" className="text-brand-700 hover:text-brand-900 text-xs font-semibold flex items-center gap-1">
            Ver todas <ArrowUpRight size={12} />
          </Link>
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_PIPELINE.map(s => {
            const count = st[s.key] || 0;
            if (count === 0 && !["rascunho","enviada_cliente","aceita"].includes(s.key)) return null;
            return (
              <button key={s.key}
                onClick={() => router.push(`/propostas?status=${s.key}`)}
                className="flex flex-col items-center gap-1 min-w-[70px] p-3 rounded-xl border border-brand-300/30 hover:border-brand-700 hover:bg-brand-50 transition-all group">
                <div className={`w-6 h-6 rounded-full ${s.cor} flex items-center justify-center shadow-sm`}>
                  <span className="text-white text-[10px] font-bold">{count}</span>
                </div>
                <span className="text-[10px] text-gray-500 font-medium text-center leading-tight">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── GRID INFERIOR ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Recentes */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-brand-300/30 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-brand-50 flex items-center justify-between">
            <h2 className="font-bold text-brand-900 text-sm">Propostas Recentes</h2>
            <Link href="/propostas" className="text-brand-700 hover:text-brand-900 text-xs font-semibold">
              Ver todas →
            </Link>
          </div>
          {!resumo?.recentes?.length ? (
            <div className="p-10 text-center">
              <FileText size={32} className="mx-auto text-brand-300 mb-3" />
              <p className="text-gray-500 text-sm">Nenhuma proposta criada ainda.</p>
              <Link href="/propostas/nova"
                className="mt-3 inline-block bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all">
                Criar primeira proposta
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-brand-50">
              {resumo.recentes.map((p: any) => (
                <div key={p.id} onClick={() => router.push(`/propostas/${p.id}`)}
                  className="px-5 py-3.5 flex items-center gap-4 hover:bg-brand-50 cursor-pointer transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-semibold text-sm text-brand-900">{p.numero}</span>
                    </div>
                    <p className="text-xs text-gray-500 truncate">{p.cliente}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Por responsável + Ações rápidas */}
        <div className="space-y-5">
          {/* Por responsável */}
          {resumo?.por_responsavel?.length > 0 && (
            <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-5">
              <h2 className="font-bold text-brand-900 text-sm mb-4">Por Responsável</h2>
              <div className="space-y-3">
                {resumo.por_responsavel.map((r: any) => {
                  const pctVal = resumo.total > 0 ? Math.round((r.total / resumo.total) * 100) : 0;
                  return (
                    <div key={r.nome}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-gray-700 truncate max-w-[120px]">{r.nome}</span>
                        <span className="text-gray-400">{r.total}</span>
                      </div>
                      <div className="w-full bg-brand-50 rounded-full h-1.5">
                        <div className="bg-brand-700 h-1.5 rounded-full transition-all"
                          style={{ width: `${pctVal}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ações rápidas */}
          <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-5">
            <h2 className="font-bold text-brand-900 text-sm mb-4">Acesso Rápido</h2>
            <div className="space-y-2">
              {[
                { href: "/propostas/nova", icon: Plus,     label: "Nova Proposta",     cor: "text-brand-700 bg-brand-50" },
                { href: "/clientes",       icon: Users,    label: "Clientes",           cor: "text-indigo-700 bg-indigo-50" },
                { href: "/catalogo",       icon: BookOpen, label: "Catálogo de Serviços", cor: "text-emerald-700 bg-emerald-50" },
              ].map(item => (
                <Link key={item.href} href={item.href}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-brand-50 transition-colors group">
                  <div className={`p-2 rounded-lg ${item.cor}`}>
                    <item.icon size={15} />
                  </div>
                  <span className="text-sm font-medium text-gray-700 group-hover:text-brand-900">{item.label}</span>
                  <ChevronRight size={13} className="text-gray-300 ml-auto group-hover:text-brand-700 transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
