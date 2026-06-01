"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { listarPropostas } from "@/lib/api";
import api from "@/lib/api";
import StatusBadge from "@/components/ui/StatusBadge";
import { Plus, Search, FileText, Download, MessageCircle, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";
import { Suspense } from "react";

const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const STATUS_OPTIONS = [
  { value: "",                      label: "Todos os status" },
  { value: "rascunho",              label: "Rascunho" },
  { value: "em_revisao",            label: "Em Revisão" },
  { value: "aprovada",              label: "Aprovada" },
  { value: "enviada_cliente",       label: "Enviada ao Cliente" },
  { value: "visualizada",           label: "Visualizada" },
  { value: "aceita",                label: "Aceita" },
  { value: "adequacao_solicitada",  label: "Adequação Solicitada" },
  { value: "adequada_reenviada",    label: "Adequada e Reenviada" },
  { value: "recusada",              label: "Recusada" },
  { value: "cancelada",             label: "Cancelada" },
  { value: "arquivada",             label: "Arquivada" },
];

function PropostasContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [propostas, setPropostas] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState(params.get("status") || "");
  const [filtroTexto, setFiltroTexto] = useState("");
  const [ordenar, setOrdenar] = useState<"data" | "valor" | "cliente">("data");
  const [baixando, setBaixando] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const p: Record<string, string> = {};
      if (filtroStatus) p.status = filtroStatus;
      if (filtroTexto)  p.q = filtroTexto;
      const r = await listarPropostas(p);
      let lista = r.data;
      if (ordenar === "valor")   lista = [...lista].sort((a,b) => (b.valor_total||0) - (a.valor_total||0));
      if (ordenar === "cliente") lista = [...lista].sort((a,b) => (a.cliente?.nome_display||"").localeCompare(b.cliente?.nome_display||""));
      setPropostas(lista);
    } catch {
      toast.error("Erro ao carregar propostas");
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus, filtroTexto, ordenar]);

  useEffect(() => { carregar(); }, [filtroStatus, ordenar]);

  const pesquisar = (e: React.FormEvent) => { e.preventDefault(); carregar(); };

  const baixarPDF = async (e: React.MouseEvent, p: any) => {
    e.stopPropagation();
    setBaixando(p.id);
    try {
      const token = localStorage.getItem("nhb_token");
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const r = await fetch(`${API_URL}/api/propostas/${p.id}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url; a.download = `${p.numero}_V${p.versao_atual}.pdf`;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
    } catch {
      toast.error("Erro ao gerar PDF.");
    } finally { setBaixando(null); }
  };

  const enviarWhatsApp = async (e: React.MouseEvent, p: any) => {
    e.stopPropagation();
    try {
      const r = await api.get(`/api/propostas/${p.id}/mensagem-whatsapp`);
      const { url_whatsapp, mensagem } = r.data;
      if (url_whatsapp) { window.open(url_whatsapp, "_blank"); }
      else { navigator.clipboard.writeText(mensagem); toast.success("Mensagem copiada!"); }
    } catch { toast.error("Erro ao gerar mensagem."); }
  };

  const fmt = (d: string | null) => d ? new Date(d).toLocaleDateString("pt-BR") : "—";

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-0.5">BrandFlow Propostas</p>
          <h1 className="text-xl font-bold text-brand-900">Propostas de Honorários</h1>
        </div>
        <Link href="/propostas/nova"
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm">
          <Plus size={16} /> Nova Proposta
        </Link>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-4 mb-5 flex flex-wrap gap-3 items-center">
        <form onSubmit={pesquisar} className="flex gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={filtroTexto} onChange={e => setFiltroTexto(e.target.value)}
              placeholder="Buscar por cliente ou número..."
              className="w-full pl-8 pr-3 py-2 text-sm border border-brand-300 rounded-xl focus:outline-none focus:border-brand-700" />
          </div>
          <button type="submit" className="px-3 py-2 bg-brand-700 text-white rounded-xl text-sm hover:bg-brand-900 transition-all">Buscar</button>
        </form>
        <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}
          className="text-sm border border-brand-300 rounded-xl px-3 py-2 focus:outline-none focus:border-brand-700 bg-white">
          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <ChevronDown size={12} />
          <select value={ordenar} onChange={e => setOrdenar(e.target.value as any)}
            className="text-xs border border-brand-300 rounded-lg px-2 py-1.5 focus:outline-none focus:border-brand-700 bg-white">
            <option value="data">Mais recentes</option>
            <option value="valor">Maior valor</option>
            <option value="cliente">Cliente (A-Z)</option>
          </select>
        </div>
        <span className="text-xs text-gray-400 ml-auto">{propostas.length} resultado{propostas.length !== 1 ? "s" : ""}</span>
      </div>

      {/* Lista */}
      <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm overflow-hidden">
        {carregando ? (
          <div className="p-12 space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-14 bg-brand-50 rounded-xl animate-pulse" />)}
          </div>
        ) : propostas.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={40} className="mx-auto text-brand-300 mb-3" />
            <p className="text-gray-500 text-sm font-medium">Nenhuma proposta encontrada.</p>
            {!filtroStatus && !filtroTexto && (
              <Link href="/propostas/nova"
                className="mt-4 inline-block bg-brand-700 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-brand-900 transition-all">
                Criar primeira proposta
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="hidden md:grid grid-cols-12 gap-2 px-5 py-3 bg-brand-900 text-white text-[10px] font-bold uppercase tracking-widest">
              <div className="col-span-2">Número</div>
              <div className="col-span-3">Cliente</div>
              <div className="col-span-2">Responsável</div>
              <div className="col-span-2">Área</div>
              <div className="col-span-1 text-right">Valor</div>
              <div className="col-span-1 text-center">Status</div>
              <div className="col-span-1 text-center">Ações</div>
            </div>
            <div className="divide-y divide-brand-50">
              {propostas.map(p => (
                <div key={p.id}
                  className="px-5 py-3.5 grid grid-cols-12 gap-2 items-center hover:bg-brand-50 cursor-pointer transition-colors group"
                  onClick={() => router.push(`/propostas/${p.id}`)}>
                  <div className="col-span-2">
                    <p className="font-semibold text-sm text-brand-900">{p.numero}</p>
                    <p className="text-[10px] text-gray-400">V{p.versao_atual} · {new Date(p.criado_em).toLocaleDateString("pt-BR")}</p>
                  </div>
                  <div className="col-span-3 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{p.cliente?.nome_display || "—"}</p>
                    <p className="text-[10px] text-gray-400 truncate">{p.cliente?.documento_display}</p>
                  </div>
                  <div className="col-span-2 text-xs text-gray-600 truncate">{p.responsavel_principal || "—"}</div>
                  <div className="col-span-2 text-xs text-gray-500 truncate">{p.area_juridica || "—"}</div>
                  <div className="col-span-1 text-right text-sm font-semibold text-brand-900">
                    {p.valor_total > 0 ? brl(p.valor_total) : "—"}
                  </div>
                  <div className="col-span-1 flex justify-center">
                    <StatusBadge status={p.status} />
                  </div>
                  {/* Ações inline */}
                  <div className="col-span-1 flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={e => baixarPDF(e, p)} title="Baixar PDF"
                      disabled={baixando === p.id}
                      className="p-1.5 rounded-lg hover:bg-brand-300/30 transition-colors disabled:opacity-50">
                      <Download size={13} className="text-brand-700" />
                    </button>
                    {p.cliente?.whatsapp && (
                      <button onClick={e => enviarWhatsApp(e, p)} title="WhatsApp"
                        className="p-1.5 rounded-lg hover:bg-green-100 transition-colors">
                        <MessageCircle size={13} className="text-green-600" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function PropostasPage() {
  return (
    <Suspense>
      <PropostasContent />
    </Suspense>
  );
}
