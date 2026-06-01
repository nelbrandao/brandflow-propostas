"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { historicoProposta } from "@/lib/api";
import { ArrowLeft, Clock, GitBranch } from "lucide-react";
import ProtectedLayout from "@/components/ui/ProtectedLayout";
import { getStatusLabel } from "@/components/ui/StatusBadge";
import toast from "react-hot-toast";

const fmt = (d: string) => d ? new Date(d).toLocaleString("pt-BR") : "—";

const ACAO_LABELS: Record<string, string> = {
  criou_proposta:    "Proposta criada",
  editou_proposta:   "Proposta editada",
  mudou_status:      "Status alterado",
  nova_versao:       "Nova versão criada",
  aceite_cliente:    "Aceite registrado pelo cliente",
};

export default function HistoricoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [dados, setDados] = useState<any>({ logs: [], versoes: [] });
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    historicoProposta(id)
      .then(r => setDados(r.data))
      .catch(() => toast.error("Erro ao carregar histórico"))
      .finally(() => setCarregando(false));
  }, [id]);

  return (
    <ProtectedLayout>
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="p-1.5 hover:bg-brand-300/30 rounded-lg transition-colors">
          <ArrowLeft size={18} className="text-brand-700" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-brand-900">Histórico da Proposta</h1>
          <p className="text-gray-500 text-xs mt-0.5">Registro completo de ações e versões</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Log de ações */}
        <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
          <h3 className="font-bold text-brand-900 text-sm mb-4 flex items-center gap-2">
            <Clock size={15} className="text-brand-700" /> Log de Ações
          </h3>
          {carregando ? (
            <p className="text-gray-400 text-sm">Carregando...</p>
          ) : dados.logs.length === 0 ? (
            <p className="text-gray-400 text-sm">Nenhuma ação registrada.</p>
          ) : (
            <div className="relative">
              <div className="absolute left-2 top-0 bottom-0 w-px bg-brand-300/50" />
              <div className="space-y-4 pl-7">
                {dados.logs.map((lg: any) => (
                  <div key={lg.id} className="relative">
                    <div className="absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full bg-brand-700 border-2 border-white shadow-sm" />
                    <p className="text-xs font-semibold text-brand-900">
                      {ACAO_LABELS[lg.acao] || lg.acao}
                    </p>
                    {lg.status_anterior && lg.status_novo && (
                      <p className="text-xs text-gray-500">
                        {getStatusLabel(lg.status_anterior)} → {getStatusLabel(lg.status_novo)}
                      </p>
                    )}
                    {lg.observacao && (
                      <p className="text-xs text-gray-600 mt-0.5 italic">"{lg.observacao}"</p>
                    )}
                    <p className="text-[10px] text-gray-400 mt-0.5">{fmt(lg.criado_em)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Versões */}
        <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
          <h3 className="font-bold text-brand-900 text-sm mb-4 flex items-center gap-2">
            <GitBranch size={15} className="text-brand-700" /> Versões
          </h3>
          {carregando ? (
            <p className="text-gray-400 text-sm">Carregando...</p>
          ) : dados.versoes.length === 0 ? (
            <p className="text-gray-400 text-sm">Nenhuma versão anterior registrada.</p>
          ) : (
            <div className="space-y-3">
              {dados.versoes.map((v: any) => (
                <div key={v.versao} className="border border-brand-300/30 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-brand-900">Versão {v.versao}</span>
                    <span className="text-[10px] text-gray-400">{fmt(v.criado_em)}</span>
                  </div>
                  {v.motivo && <p className="text-xs text-gray-500 mt-1">{v.motivo}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    </ProtectedLayout>
  );
}
