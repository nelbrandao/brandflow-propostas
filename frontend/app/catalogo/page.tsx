"use client";
import { useEffect, useState } from "react";
import { listarCatalogo, mudarStatusServico } from "@/lib/api";
import { BookOpen, Plus, Eye, EyeOff } from "lucide-react";
import ProtectedLayout from "@/components/ui/ProtectedLayout";
import toast from "react-hot-toast";
import clsx from "clsx";

const TIPOS = ["recorrente", "especifico", "ambos"];

export default function CatalogoPage() {
  const [servicos, setServicos] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [areaFiltro, setAreaFiltro] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("");
  const [mostrarInativos, setMostrarInativos] = useState(false);

  const areas = [...new Set(servicos.map(s => s.area_juridica))].sort();

  const carregar = async () => {
    setCarregando(true);
    try {
      const params: Record<string, string> = {};
      if (mostrarInativos) params.status = "inativo";
      if (areaFiltro) params.area = areaFiltro;
      if (tipoFiltro) params.tipo = tipoFiltro;
      const r = await listarCatalogo(params);
      setServicos(r.data);
    } catch {
      toast.error("Erro ao carregar catálogo");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => { carregar(); }, [mostrarInativos, areaFiltro, tipoFiltro]);

  const toggleStatus = async (s: any) => {
    try {
      await mudarStatusServico(s.id, s.status === "ativo" ? "inativo" : "ativo");
      toast.success(s.status === "ativo" ? "Serviço inativado" : "Serviço ativado");
      carregar();
    } catch {
      toast.error("Erro ao alterar status");
    }
  };

  return (
    <ProtectedLayout>
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-brand-900">Catálogo de Serviços</h1>
          <p className="text-gray-500 text-xs mt-0.5">Serviços jurídicos disponíveis para propostas</p>
        </div>
        <a href="/catalogo/novo"
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm">
          <Plus size={16} /> Novo Serviço
        </a>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-sm border border-brand-300/30 p-4 mb-5 flex flex-wrap gap-3 items-center">
        <select value={areaFiltro} onChange={e => setAreaFiltro(e.target.value)}
          className="text-sm border border-brand-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-700">
          <option value="">Todas as áreas</option>
          {areas.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <select value={tipoFiltro} onChange={e => setTipoFiltro(e.target.value)}
          className="text-sm border border-brand-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-700">
          <option value="">Todos os tipos</option>
          <option value="recorrente">Recorrente</option>
          <option value="especifico">Específico</option>
          <option value="ambos">Ambos</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer ml-auto">
          <input type="checkbox" checked={mostrarInativos} onChange={e => setMostrarInativos(e.target.checked)}
            className="rounded border-brand-300 text-brand-700" />
          Mostrar inativos
        </label>
        <span className="text-xs text-gray-400">{servicos.length} serviço(s)</span>
      </div>

      {/* Lista */}
      <div className="grid gap-3">
        {carregando ? (
          <div className="bg-white rounded-xl p-12 text-center text-gray-400 text-sm">Carregando...</div>
        ) : servicos.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center">
            <BookOpen size={40} className="mx-auto text-brand-300 mb-3" />
            <p className="text-gray-500 text-sm">Nenhum serviço no catálogo.</p>
          </div>
        ) : servicos.map(s => (
          <div key={s.id}
            className={clsx(
              "bg-white rounded-xl border shadow-sm p-5 transition-all",
              s.status === "ativo" ? "border-brand-300/30" : "border-gray-200 opacity-60"
            )}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-bold text-sm text-brand-900">{s.nome}</span>
                  <span className="bg-brand-50 text-brand-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    {s.area_juridica}
                  </span>
                  <span className="bg-gray-100 text-gray-600 text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize">
                    {s.tipo_servico}
                  </span>
                </div>
                {s.descricao_cliente && (
                  <p className="text-xs text-gray-600 line-clamp-2">{s.descricao_cliente}</p>
                )}
                {s.percentual_exito_padrao > 0 && (
                  <p className="text-xs text-gray-400 mt-1">Êxito padrão: {s.percentual_exito_padrao}%</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a href={`/catalogo/${s.id}/editar`}
                  className="border border-brand-300 text-brand-700 hover:border-brand-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all">
                  Editar
                </a>
                <button onClick={() => toggleStatus(s)}
                  className={clsx(
                    "p-1.5 rounded-lg border transition-all",
                    s.status === "ativo"
                      ? "border-green-200 text-green-600 hover:bg-green-50"
                      : "border-gray-200 text-gray-400 hover:bg-gray-50"
                  )}>
                  {s.status === "ativo" ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
    </ProtectedLayout>
  );
}
