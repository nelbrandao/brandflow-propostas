"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { criarServico } from "@/lib/api";
import { ArrowLeft, Save } from "lucide-react";
import toast from "react-hot-toast";

const AREAS = ["SaÃºde","Empresarial","TributÃÂ¡ria","SucessÃÂµes","CÃÂ­vel",
  "Trabalhista","Contratual","Familiar","PrevidenciÃÂ¡rio","Administrativo","Criminal","Outro"];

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
      toast.error("Nome e ÃÂ¡rea jurÃÂ­dica sÃÂ£o obrigatÃÂ³rios."); return;
    }
    setSalvando(true);
    try {
      await criarServico({
        ...form,
        honorario_sugerido: form.honorario_sugerido ? parseFloat(form.honorario_sugerido) : null,
        percentual_exito_padrao: parseFloat(form.percentual_exito_padrao) || 30,
        ordem: parseInt(form.ordem) || 0,
      });
      toast.success("ServiÃÂ§o criado no catÃÂ¡logo!");
      router.push("/catalogo");
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro ao criar serviÃÂ§o.");
    } finally { setSalvando(false); }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="p-1.5 hover:bg-brand-300/30 rounded-lg transition-colors">
          <ArrowLeft size={18} className="text-brand-700" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-brand-900">Novo ServiÃÂ§o</h1>
          <p className="text-gray-500 text-xs mt-0.5">CatÃÂ¡logo de ServiÃÂ§os JurÃÂ­dicos</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-brand-900 mb-1">Nome do serviÃÂ§o *</label>
            <input type="text" value={form.nome} onChange={set("nome")}
              placeholder="Ex: RevisÃÂ£o de Reajuste de Plano de SaÃºde"
              className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">ÃÂrea jurÃÂ­dica *</label>
            <select value={form.area_juridica} onChange={set("area_juridica")}
              className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700">
              <option value="">Selecionar...</option>
              {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">Tipo de serviÃÂ§o</label>
            <select value={form.tipo_servico} onChange={set("tipo_servico")}
              className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700">
              <option value="especifico">EspecÃÂ­fico</option>
              <option value="recorrente">Recorrente (mensal)</option>
              <option value="ambos">Ambos</option>
            </select>
          </div>
        </div>

        {[
          { key: "descricao_cliente",   label: "DescriÃÂ§ÃÂ£o para o cliente",    rows: 3, ph: "Texto que aparecerÃÂ¡ na proposta ao cliente..." },
          { key: "descricao_interna",   label: "DescriÃÂ§ÃÂ£o interna",           rows: 2, ph: "Notas tÃÂ©cnicas internas sobre este serviÃÂ§o..." },
          { key: "escopo_incluido",     label: "Escopo incluÃÂ­do",             rows: 4, ph: "Um item por linha..." },
          { key: "itens_nao_incluidos", label: "Itens nÃÂ£o incluÃÂ­dos",         rows: 3, ph: "Um item por linha..." },
          { key: "documentos_necessarios", label: "Documentos necessÃÂ¡rios",   rows: 3, ph: "Um documento por linha..." },
          { key: "template_proposta",   label: "Template de texto da proposta", rows: 4, ph: "Texto padrÃÂ£o para propostas com este serviÃÂ§o..." },
        ].map(f => (
          <div key={f.key}>
            <label className="block text-xs font-semibold text-brand-900 mb-1">{f.label}</label>
            <textarea rows={f.rows} value={form[f.key]} onChange={set(f.key)} placeholder={f.ph}
              className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
          </div>
        ))}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">HonorÃÂ¡rio sugerido (R$)</label>
            <input type="number" step="0.01" min="0" value={form.honorario_sugerido} onChange={set("honorario_sugerido")}
              placeholder="0,00"
              className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1">% ÃÅ xito padrÃÂ£o</label>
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
          <label className="block text-xs font-semibold text-brand-900 mb-1">Tags (separadas por vÃÂ­rgula)</label>
          <input type="text" value={form.tags} onChange={set("tags")}
            placeholder="Ex: tributÃÂ¡rio, plano de saÃºde, equiparaÃÂ§ÃÂ£o"
            className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
        </div>

        <div className="flex gap-3 pt-2">
          <button onClick={() => router.back()}
            className="flex-1 border border-brand-300 text-brand-700 py-2.5 rounded-lg text-sm font-semibold hover:border-brand-700 transition-all">
            Cancelar
          </button>
          <button onClick={salvar} disabled={salvando}
            className="flex-1 flex items-center justify-center gap-2 bg-brand-700 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all disabled:opacity-60">
            <Save size={15} /> {salvando ? "Salvando..." : "Criar ServiÃÂ§o"}
          </button>
        </div>
      </div>
    </div>
  );
}
