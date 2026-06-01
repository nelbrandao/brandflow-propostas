"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { listarPropostas } from "@/lib/api";
import ProtectedLayout from "@/components/ui/ProtectedLayout";
import StatusBadge from "@/components/ui/StatusBadge";
import { Plus, Search, Filter, FileText } from "lucide-react";
import toast from "react-hot-toast";

const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "rascunho",             label: "Rascunho" },
  { value: "em_revisao",           label: "Em Revisão" },
  { value: "aprovada",             label: "Aprovada" },
  { value: "enviada_cliente",      label: "Enviada ao Cliente" },
  { value: "visualizada",          label: "Visualizada" },
  { value: "aceita",               label: "Aceita" },
  { value: "adequacao_solicitada", label: "Adequação Solicitada" },
  { value: "adequada_reenviada",   label: "Adequada e Reenviada" },
  { value: "recusada",             label: "Recusada" },
  { value: "cancelada",            label: "Cancelada" },
  { value: "arquivada",            label: "Arquivada" },
];

export default function PropostasPage() {
  const router = useRouter();
  const [propostas, setPropostas] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState("");
  const [filtroTexto, setFiltroTexto] = useState("");

  const carregar = async () => {
    setCarregando(true);
    try {
      const params: Record<string, string> = {};
      if (filtroStatus) params.status = filtroStatus;
      if (filtroTexto)  params.q = filtroTexto;
      const r = await listarPropostas(params);
      setPropostas(r.data);
    } catch {
      toast.error("Erro ao carregar propostas");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => { carregar(); }, [filtroStatus]);

  const pesquisar = (e: React.FormEvent) => { e.preventDefault(); carregar(); };

  return (
    <ProtectedLayout>
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-brand-900">Propostas de Honorários</h1>
          <p className="text-gray-500 text-xs mt-0.5">Elaboração, controle e envio de propostas de honorários advocatícios</p>
        </div>
        <Link href="/propostas/nova"
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm">
          <Plus size={16} /> Nova Proposta
        </Link>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-sm border border-brand-300/30 p-4 mb-5 flex flex-wrap gap-3 items-center">
        <form onSubmit={pesquisar} className="flex gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={filtroTexto}
              onChange={e => setFiltroTexto(e.target.value)}
              placeholder="Buscar por cliente ou número..."
              className="w-full pl-8 pr-3 py-2 text-sm border border-brand-300 rounded-lg focus:outline-none focus:border-brand-700"
            />
          </div>
          <button type="submit" className="px-3 py-2 bg-brand-700 text-white rounded-lg text-sm hover:bg-brand-900 transition-all">
            Buscar
          </button>
        </form>

        <div className="flex items-center gap-2">
          <Filter size={14} className="text-gray-400" />
          <select
            value={filtroStatus}
            onChange={e => setFiltroStatus(e.target.value)}
            className="text-sm border border-brand-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-700"
          >
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <span className="text-xs text-gray-400 ml-auto">{propostas.length} proposta(s)</span>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-xl shadow-sm border border-brand-300/30 overflow-hidden">
        {carregando ? (
          <div className="p-12 text-center text-gray-400 text-sm">Carregando...</div>
        ) : propostas.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={40} className="mx-auto text-brand-300 mb-3" />
            <p className="text-gray-500 text-sm">Nenhuma proposta encontrada.</p>
            <Link href="/propostas/nova"
              className="mt-3 inline-block bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all">
              Criar nova proposta
            </Link>
          </div>
        ) : (
          <>
            {/* Header da tabela */}
            <div className="hidden md:grid grid-cols-12 gap-2 px-5 py-3 bg-brand-900 text-white text-xs font-semibold uppercase tracking-wide">
              <div className="col-span-2">Número</div>
              <div className="col-span-3">Cliente</div>
              <div className="col-span-2">Responsável</div>
              <div className="col-span-2">Área</div>
              <div className="col-span-1 text-right">Valor</div>
              <div className="col-span-2 text-center">Status</div>
            </div>

            <div className="divide-y divide-brand-50">
              {propostas.map(p => (
                <div key={p.id}
                  onClick={() => router.push(`/propostas/${p.id}`)}
                  className="px-5 py-3.5 hover:bg-brand-50 cursor-pointer transition-colors grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <div className="col-span-2">
                    <span className="font-semibold text-sm text-brand-900">{p.numero}</span>
                    <span className="text-gray-400 text-xs ml-1">V{p.versao_atual}</span>
                  </div>
                  <div className="col-span-3">
                    <p className="text-sm font-medium text-gray-800 truncate">{p.cliente?.nome_display || "—"}</p>
                    <p className="text-xs text-gray-400">{p.cliente?.documento_display}</p>
                  </div>
                  <div className="col-span-2 text-xs text-gray-600 truncate">
                    {p.responsavel_principal || "—"}
                  </div>
                  <div className="col-span-2 text-xs text-gray-600 truncate">
                    {p.area_juridica || "—"}
                  </div>
                  <div className="col-span-1 text-right text-sm font-medium text-brand-900">
                    {p.valor_total > 0 ? brl(p.valor_total) : "—"}
                  </div>
                  <div className="col-span-2 flex justify-center">
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
    </ProtectedLayout>
  );
}
