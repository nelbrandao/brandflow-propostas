"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { listarPropostas, dashboardResumo } from "@/lib/api";
import StatusBadge, { getStatusLabel } from "@/components/ui/StatusBadge";
import { FileText, Users, BookOpen, Plus, Clock, CheckCircle, Send, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";

const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

export default function DashboardPage() {
  const router = useRouter();
  const [resumo, setResumo] = useState<any>({ total: 0, por_status: {} });
  const [recentes, setRecentes] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [nomeUsuario, setNomeUsuario] = useState("");

  useEffect(() => {
    const u = localStorage.getItem("nhb_user");
    if (u) setNomeUsuario(JSON.parse(u).nome?.split(" ")[0] || "");
  }, []);

  useEffect(() => {
    Promise.all([dashboardResumo(), listarPropostas()])
      .then(([r, p]) => {
        setResumo(r.data);
        setRecentes(p.data.slice(0, 8));
      })
      .catch(() => toast.error("Erro ao carregar dados"))
      .finally(() => setCarregando(false));
  }, []);

  const st = resumo.por_status || {};

  const cards = [
    { label: "Total de Propostas", valor: resumo.total, icon: FileText,    cor: "bg-brand-700",  filtro: "" },
    { label: "Enviadas ao Cliente", valor: st.enviada_cliente || 0, icon: Send, cor: "bg-indigo-600", filtro: "enviada_cliente" },
    { label: "Aceitas",            valor: st.aceita || 0, icon: CheckCircle, cor: "bg-green-600",  filtro: "aceita" },
    { label: "Aguardando Revisão", valor: (st.rascunho || 0) + (st.em_revisao || 0), icon: Clock, cor: "bg-amber-500", filtro: "rascunho" },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-brand-900">
          {nomeUsuario ? `Olá, ${nomeUsuario}.` : "Dashboard"}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          N.H. Brandão Advocacia — BrandFlow Propostas
        </p>
      </div>

      {/* Cards de resumo — clicáveis */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(({ label, valor, icon: Icon, cor, filtro }) => (
          <div key={label}
            onClick={() => router.push(`/propostas${filtro ? `?status=${filtro}` : ""}`)}
            className="bg-white rounded-xl shadow-sm border border-brand-300/30 p-5 flex items-center gap-4 cursor-pointer hover:border-brand-700 hover:shadow-md transition-all group">
            <div className={`${cor} p-3 rounded-lg group-hover:opacity-90 transition-opacity`}>
              <Icon size={20} className="text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-brand-900">{valor}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Ações rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Link href="/propostas/nova"
          className="flex items-center gap-3 bg-brand-700 hover:bg-brand-900 text-white px-5 py-4 rounded-xl font-semibold text-sm transition-all shadow-sm">
          <Plus size={20} /> Nova Proposta
        </Link>
        <Link href="/clientes"
          className="flex items-center gap-3 bg-white hover:bg-brand-50 text-brand-900 border border-brand-300 px-5 py-4 rounded-xl font-semibold text-sm transition-all shadow-sm">
          <Users size={20} /> Clientes
        </Link>
        <Link href="/catalogo"
          className="flex items-center gap-3 bg-white hover:bg-brand-50 text-brand-900 border border-brand-300 px-5 py-4 rounded-xl font-semibold text-sm transition-all shadow-sm">
          <BookOpen size={20} /> Catálogo de Serviços
        </Link>
      </div>

      {/* Propostas recentes */}
      <div className="bg-white rounded-xl shadow-sm border border-brand-300/30 overflow-hidden">
        <div className="px-5 py-4 border-b border-brand-50 flex items-center justify-between">
          <h2 className="font-bold text-brand-900 text-sm">Propostas Recentes</h2>
          <Link href="/propostas" className="text-brand-700 hover:text-brand-900 text-xs font-semibold">
            Ver todas →
          </Link>
        </div>

        {carregando ? (
          <div className="p-8 text-center text-gray-400 text-sm">Carregando...</div>
        ) : recentes.length === 0 ? (
          <div className="p-8 text-center">
            <FileText size={32} className="mx-auto text-brand-300 mb-3" />
            <p className="text-gray-500 text-sm">Nenhuma proposta criada ainda.</p>
            <Link href="/propostas/nova"
              className="mt-3 inline-block bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all">
              Criar primeira proposta
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-brand-50">
            {recentes.map((p) => (
              <div key={p.id}
                onClick={() => router.push(`/propostas/${p.id}`)}
                className="px-5 py-4 flex items-center gap-4 hover:bg-brand-50 cursor-pointer transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm text-brand-900">{p.numero}</span>
                    <span className="text-gray-400 text-xs">V{p.versao_atual}</span>
                  </div>
                  <p className="text-sm text-gray-700 truncate">{p.cliente?.nome_display}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {p.responsavel_principal && `Resp.: ${p.responsavel_principal}`}
                    {p.area_juridica && ` · ${p.area_juridica}`}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <StatusBadge status={p.status} />
                  {p.valor_total > 0 && (
                    <span className="text-xs text-gray-500">{brl(p.valor_total)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
