"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ProtectedLayout from "@/components/ui/ProtectedLayout";
import { criarServico } from "@/lib/api";
import { ArrowLeft, Save } from "lucide-react";
import toast from "react-hot-toast";

const AREAS = ["Saúde","Empresarial","Tributária","Sucessões","Cível",
  "Trabalhista","Contratual","Familiar","Previdenciário","Administrativo","Criminal","Outro"];

const EMPTY = {
  nome: "", area_juridica: "", tipo_servico: "especifico",
  descricao_cliente: "", descricao_interna: "", escopo_incluido: "",
  itens_nao_incluidos: "", documentos_necessarios: "",
  honorario_sugerido: "", percentual_exito_padrao: "30",
  template_proposta: "", tags: "", status: "ativo", ordem: "0",
};

export default function NovoServicoPage() {
  const router = useRouter();
  const [form, setForm] = useState<Record<string, string>>(EMPTY);
  const [salvando, setSalvando] = useState(false);

  const set = (k: string) => (e: any) => setForm(p => ({ ...p, [k]: e.target.value }));

  const salvar = async () => {
    if (!form.nome || !form.area_juridica) {
      toast.error("Nome e área jurídica são obrigatórios."); return;
    }
    setSalvando(true);
    try {
      await criarServico({
        ...form,
        honorario_sugerido: form.honorario_sugerido ? parseFloat(form.honorario_sugerido) : null,
        percentual_exito_padrao: parseFloat(form.percentual_exito_padrao) || 30,
        ordem: parseInt(form.ordem) || 0,
      });
      toast.success("Serviço criado no catálogo!");
      router.push("/catalogo");
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro ao criar serviço.");
    } finally { setSalvando(false); }
  };

  return (
    <ProtectedLayout>
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="p-1.5 hover:bg-brand-300/30 rounded-lg transition-colors">
          <ArrowLeft size={18} className="text-brand-700" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-brand-900">Novo Serviço</h1>
          <p className="text-gray-500 text-xs mt-0.5">Catálogo de Serviços Jurídicos</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-brand-900 mb-1">Nome do serviço *</label>
            <input type="text" value={form.nome} onChange={set("nome")}
              placeholder="Ex: Revisão de Reajuste de Plano de Saúde"
              className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">Área jurídica *</label>
            <select value={form.area_juridica} onChange={set("area_juridica")}
              className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700">
              <option value="">Selecionar...</option>
              {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">Tipo de serviço</label>
            <select value={form.tipo_servico} onChange={set("tipo_servico")}
              className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700">
              <option value="especifico">Específico</option>
              <option value="recorrente">Recorrente (mensal)</option>
              <option value="ambos">Ambos</option>
            </select>
          </div>
        </div>

        {[
          { key: "descricao_cliente",   label: "Descrição para o cliente",    rows: 3, ph: "Texto que aparecerá na proposta ao cliente..." },
          { key: "descricao_interna",   label: "Descrição interna",           rows: 2, ph: "Notas técnicas internas sobre este serviço..." },
          { key: "escopo_incluido",     label: "Escopo incluído",             rows: 4, ph: "Um item por linha..." },
          { key: "itens_nao_incluidos", label: "Itens não incluídos",         rows: 3, ph: "Um item por linha..." },
          { key: "documentos_necessarios", label: "Documentos necessários",   rows: 3, ph: "Um documento por linha..." },
          { key: "template_proposta",   label: "Template de texto da proposta", rows: 4, ph: "Texto padrão para propostas com este serviço..." },
        ].map(f => (
          <div key={f.key}>
            <label className="block text-xs font-semibold text-brand-900 mb-1">{f.label}</label>
            <textarea rows={f.rows} value={form[f.key]} onChange={set(f.key)} placeholder={f.ph}
              className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
          </div>
        ))}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">Honorário sugerido (R$)</label>
            <input type="number" step="0.01" min="0" value={form.honorario_sugerido} onChange={set("honorario_sugerido")}
              placeholder="0,00"
              className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">% Êxito padrão</label>
            <input type="number" step="5" min="0" max="50" value={form.percentual_exito_padrao} onChange={set("percentual_exito_padrao")}
              className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">Ordem na lista</label>
            <input type="number" min="0" value={form.ordem} onChange={set("ordem")}
              className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-900 mb-1">Tags (separadas por vírgula)</label>
          <input type="text" value={form.tags} onChange={set("tags")}
            placeholder="Ex: tributário, plano de saúde, equiparação"
            className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
        </div>

        <div className="flex gap-3 pt-2">
          <button onClick={() => router.back()}
            className="flex-1 border border-brand-300 text-brand-700 py-2.5 rounded-lg text-sm font-semibold hover:border-brand-700 transition-all">
            Cancelar
          </button>
          <button onClick={salvar} disabled={salvando}
            className="flex-1 flex items-center justify-center gap-2 bg-brand-700 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all disabled:opacity-60">
            <Save size={15} /> {salvando ? "Salvando..." : "Criar Serviço"}
          </button>
        </div>
      </div>
    </div>
    </ProtectedLayout>
  );
}
