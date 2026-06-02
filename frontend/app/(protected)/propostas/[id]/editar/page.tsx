"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { buscarProposta, atualizarProposta, listarResponsaveis, listarCatalogo } from "@/lib/api";
import { ArrowLeft, Save, Check } from "lucide-react";
import toast from "react-hot-toast";

const FORMAS_PAGAMENTO = [
  { val: "pix", label: "PIX" },
  { val: "boleto", label: "Boleto" },
  { val: "cartao", label: "Cartão" },
  { val: "transferencia", label: "Transferência" },
  { val: "outro", label: "Outra" },
];

const AREAS = [
  "Multi-Serviços","Saúde","Empresarial","Tributária","Sucessões","Cível",
  "Trabalhista","Contratual","Familiar","Previdenciário","Administrativo","Criminal","Outro"
];

const MODALIDADES = [
  { val: "presencial", label: "Presencial" },
  { val: "telefone", label: "Telefone" },
  { val: "whatsapp", label: "WhatsApp" },
  { val: "videoconferencia", label: "Videoconferência" },
  { val: "email", label: "E-mail" },
  { val: "outro", label: "Outro" },
];

const PERCENTUAIS_EXITO = [10, 15, 20, 25, 30, 35, 40, 45, 50];

export default function EditarPropostaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [proposta, setProposta] = useState<any>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [responsaveisDisp, setResponsaveisDisp] = useState<any[]>([]);

  // Campos editáveis
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    Promise.all([
      buscarProposta(id),
      listarResponsaveis(),
    ]).then(([p, r]) => {
      const prop = p.data;
      setProposta(prop);
      setResponsaveisDisp(r.data);

      // Pré-preencher formulário com dados existentes
      setForm({
        tipo_proposta: prop.tipo_proposta || "especifico",
        area_juridica: prop.area_juridica || "",
        data_reuniao: prop.data_reuniao ? prop.data_reuniao.substring(0, 10) : "",
        modalidade_reuniao: prop.modalidade_reuniao || "presencial",
        participantes_internos: prop.participantes_internos || "",
        participantes_cliente: prop.participantes_cliente || "",
        resumo_demanda: prop.resumo_demanda || "",
        escopo_servicos: prop.escopo_servicos || "",
        itens_nao_incluidos: prop.itens_nao_incluidos || "",
        documentos_necessarios: prop.documentos_necessarios || "",
        observacoes_internas: prop.observacoes_internas || "",
        observacoes_cliente: prop.observacoes_cliente || "",
        data_validade: prop.data_validade ? prop.data_validade.substring(0, 10) : "",
        // Responsáveis
        responsaveis: prop.responsaveis?.map((r: any) => ({
          responsavel_id: r.responsavel_id,
          eh_principal: r.eh_principal,
        })) || [],
        // Serviços
        servicos: prop.servicos?.map((s: any) => ({
          catalogo_servico_id: s.catalogo_servico_id,
          nome_servico: s.nome_servico,
          descricao: s.descricao || "",
          area_juridica: s.area_juridica || "",
          tipo_servico: s.tipo_servico || "especifico",
          ordem: s.ordem || 0,
        })) || [],
        // Pagamentos
        pagamentos: prop.pagamentos?.map((p: any) => ({
          numero_parcela: p.numero_parcela,
          descricao: p.descricao || "",
          valor: p.valor?.toString() || "",
          data_vencimento: p.data_vencimento ? p.data_vencimento.substring(0, 10) : "",
          forma_pagamento: p.forma_pagamento || "pix",
        })) || [],
        // Êxito
        honorario_exito: prop.honorario_exito || { tem_exito: false, percentual: 30, base_calculo: "proveito_economico" },
      });
    }).catch(() => {
      toast.error("Erro ao carregar proposta");
      router.replace(`/propostas/${id}`);
    }).finally(() => setCarregando(false));
  }, [id]);

  const set = (k: string, v: any) => setForm((p: any) => ({ ...p, [k]: v }));

  const toggleResponsavel = (rid: string) => {
    setForm((p: any) => {
      const existe = p.responsaveis.find((r: any) => r.responsavel_id === rid);
      if (existe) {
        return { ...p, responsaveis: p.responsaveis.filter((r: any) => r.responsavel_id !== rid) };
      }
      return { ...p, responsaveis: [...p.responsaveis, { responsavel_id: rid, eh_principal: p.responsaveis.length === 0 }] };
    });
  };

  const definirPrincipal = (rid: string) => {
    setForm((p: any) => ({
      ...p,
      responsaveis: p.responsaveis.map((r: any) => ({ ...r, eh_principal: r.responsavel_id === rid }))
    }));
  };

  const atualizarParcela = (idx: number, campo: string, valor: string) => {
    setForm((p: any) => ({
      ...p,
      pagamentos: p.pagamentos.map((pg: any, i: number) => i === idx ? { ...pg, [campo]: valor } : pg)
    }));
  };

  const adicionarParcela = () => {
    setForm((p: any) => ({
      ...p,
      pagamentos: [...p.pagamentos, {
        numero_parcela: p.pagamentos.length + 1,
        descricao: `Parcela ${p.pagamentos.length + 1}`,
        valor: "", data_vencimento: "", forma_pagamento: "pix",
      }]
    }));
  };

  const removerParcela = (idx: number) => {
    setForm((p: any) => ({
      ...p,
      pagamentos: p.pagamentos
        .filter((_: any, i: number) => i !== idx)
        .map((pg: any, i: number) => ({ ...pg, numero_parcela: i + 1 }))
    }));
  };

  const salvar = async () => {
    setSalvando(true);
    try {
      const payload = {
        ...proposta,  // mantém cliente_id e outros campos fixos
        ...form,
        pagamentos: form.pagamentos.map((p: any) => ({
          ...p, valor: parseFloat(p.valor) || 0
        })),
      };
      await atualizarProposta(id, payload);
      toast.success("Proposta atualizada com sucesso!");
      router.push(`/propostas/${id}`);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro ao salvar proposta.");
    } finally { setSalvando(false); }
  };

  if (carregando) return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-brand-50 rounded-xl w-64" />
        <div className="h-64 bg-brand-50 rounded-2xl" />
      </div>
    </div>
  );

  if (!proposta) return null;

  const inp = "w-full border border-brand-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700";
  const ta  = `${inp} resize-none`;
  const lbl = "block text-xs font-semibold text-brand-900 mb-1.5 uppercase tracking-wide";

  return (
    <div className="p-6 max-w-4xl mx-auto pb-20">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => router.back()} className="p-1.5 hover:bg-brand-300/30 rounded-lg transition-colors">
          <ArrowLeft size={18} className="text-brand-700" />
        </button>
        <div className="flex-1">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Editando</p>
          <h1 className="text-xl font-bold text-brand-900">{proposta.numero} — Versão {proposta.versao_atual}</h1>
          <p className="text-sm text-gray-500">{proposta.cliente?.nome_display}</p>
        </div>
        <button onClick={salvar} disabled={salvando}
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-60 shadow-sm">
          <Save size={15} /> {salvando ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>

      <div className="space-y-6">

        {/* ── INFORMAÇÕES DA REUNIÃO ── */}
        <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-6">
          <h2 className="font-bold text-brand-900 text-sm mb-5">Informações da Reunião e Demanda</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Tipo de Proposta</label>
              <div className="flex gap-2">
                {[{v:"especifico",l:"Serviço Específico"},{v:"empresarial",l:"Proposta Empresarial"}].map(t => (
                  <button key={t.v} onClick={() => set("tipo_proposta", t.v)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${form.tipo_proposta === t.v ? "bg-brand-700 text-white border-brand-700" : "border-brand-300 text-brand-700 hover:border-brand-700"}`}>
                    {t.l}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={lbl}>Área Jurídica</label>
              <select value={form.area_juridica} onChange={e => set("area_juridica", e.target.value)} className={inp}>
                <option value="">Selecionar...</option>
                {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Data da Reunião</label>
              <input type="date" value={form.data_reuniao} onChange={e => set("data_reuniao", e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Modalidade</label>
              <select value={form.modalidade_reuniao} onChange={e => set("modalidade_reuniao", e.target.value)} className={inp}>
                {MODALIDADES.map(m => <option key={m.val} value={m.val}>{m.label}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={lbl}>Resumo da Demanda</label>
              <textarea rows={4} value={form.resumo_demanda} onChange={e => set("resumo_demanda", e.target.value)} className={ta} />
            </div>
            <div className="md:col-span-2">
              <label className={lbl}>Escopo dos Serviços</label>
              <textarea rows={4} value={form.escopo_servicos} onChange={e => set("escopo_servicos", e.target.value)}
                placeholder="Um item por linha..." className={ta} />
            </div>
            <div className="md:col-span-2">
              <label className={lbl}>Documentos Necessários</label>
              <textarea rows={3} value={form.documentos_necessarios} onChange={e => set("documentos_necessarios", e.target.value)}
                placeholder="Um item por linha..." className={ta} />
            </div>
            <div>
              <label className={lbl}>Itens Não Incluídos</label>
              <textarea rows={3} value={form.itens_nao_incluidos} onChange={e => set("itens_nao_incluidos", e.target.value)}
                placeholder="Um item por linha..." className={ta} />
            </div>
            <div>
              <label className={lbl}>Validade da Proposta</label>
              <input type="date" value={form.data_validade} onChange={e => set("data_validade", e.target.value)} className={inp} />
            </div>
            <div className="md:col-span-2">
              <label className={lbl}>Observações ao Cliente</label>
              <textarea rows={2} value={form.observacoes_cliente} onChange={e => set("observacoes_cliente", e.target.value)} className={ta} />
            </div>
            <div className="md:col-span-2">
              <label className={lbl}>Observações Internas (não aparecem no PDF)</label>
              <textarea rows={2} value={form.observacoes_internas} onChange={e => set("observacoes_internas", e.target.value)} className={ta} />
            </div>
          </div>
        </div>

        {/* ── RESPONSÁVEIS ── */}
        <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-6">
          <h2 className="font-bold text-brand-900 text-sm mb-5">Responsáveis</h2>
          <div className="space-y-2">
            {responsaveisDisp.map(r => {
              const sel = form.responsaveis.find((x: any) => x.responsavel_id === r.id);
              return (
                <div key={r.id} className={`flex items-center gap-4 p-3.5 rounded-xl border cursor-pointer transition-all ${sel ? "bg-brand-50 border-brand-700" : "border-brand-300/50 hover:border-brand-300"}`}
                  onClick={() => toggleResponsavel(r.id)}>
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${sel ? "bg-brand-700 border-brand-700" : "border-brand-300"}`}>
                    {sel && <Check size={12} className="text-white" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-brand-900">{r.nome}</p>
                    <p className="text-xs text-gray-400">{r.oab}</p>
                  </div>
                  {sel && (
                    <button onClick={e => { e.stopPropagation(); definirPrincipal(r.id); }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-all ${sel.eh_principal ? "bg-brand-700 text-white border-brand-700" : "border-brand-300 text-brand-700 hover:border-brand-700"}`}>
                      {sel.eh_principal ? "Principal ★" : "Definir como principal"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── HONORÁRIOS ── */}
        <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-brand-900 text-sm">Honorários Iniciais</h2>
            <button onClick={adicionarParcela}
              className="text-xs text-brand-700 hover:text-brand-900 font-semibold border border-brand-300 hover:border-brand-700 px-3 py-1.5 rounded-lg transition-all">
              + Adicionar parcela
            </button>
          </div>
          <div className="space-y-3">
            {form.pagamentos?.map((pg: any, i: number) => (
              <div key={i} className="grid grid-cols-5 gap-2 items-end">
                <div>
                  <label className={lbl}>Descrição</label>
                  <input type="text" value={pg.descricao}
                    onChange={e => atualizarParcela(i, "descricao", e.target.value)} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Valor (R$)</label>
                  <input type="number" step="0.01" min="0" value={pg.valor}
                    onChange={e => atualizarParcela(i, "valor", e.target.value)} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Vencimento</label>
                  <input type="date" value={pg.data_vencimento}
                    onChange={e => atualizarParcela(i, "data_vencimento", e.target.value)} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Forma</label>
                  <select value={pg.forma_pagamento}
                    onChange={e => atualizarParcela(i, "forma_pagamento", e.target.value)} className={inp}>
                    {FORMAS_PAGAMENTO.map(f => <option key={f.val} value={f.val}>{f.label}</option>)}
                  </select>
                </div>
                <button onClick={() => removerParcela(i)}
                  className="pb-0.5 text-red-400 hover:text-red-600 text-lg font-bold transition-colors">×</button>
              </div>
            ))}
            {form.pagamentos?.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Nenhuma parcela. Clique em "+ Adicionar parcela".</p>
            )}
          </div>
        </div>

        {/* ── HONORÁRIOS DE ÊXITO ── */}
        <div className="bg-white rounded-2xl border border-brand-300/30 shadow-sm p-6">
          <h2 className="font-bold text-brand-900 text-sm mb-5">Honorários de Êxito</h2>
          <div className="flex gap-3 mb-5">
            {[{v:true,l:"Com honorários de êxito"},{v:false,l:"Sem honorários de êxito"}].map(op => (
              <button key={String(op.v)} onClick={() => set("honorario_exito", { ...form.honorario_exito, tem_exito: op.v })}
                className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border-2 transition-all ${form.honorario_exito?.tem_exito === op.v ? (op.v ? "bg-brand-700 text-white border-brand-700" : "bg-gray-600 text-white border-gray-600") : "border-brand-300 text-brand-700"}`}>
                {op.l}
              </button>
            ))}
          </div>
          {form.honorario_exito?.tem_exito && (
            <div>
              <label className={lbl}>Percentual de Êxito</label>
              <div className="flex flex-wrap gap-2">
                {PERCENTUAIS_EXITO.map(p => (
                  <button key={p} onClick={() => set("honorario_exito", { ...form.honorario_exito, percentual: p })}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${form.honorario_exito?.percentual === p ? "bg-brand-700 text-white border-brand-700" : "border-brand-300 text-brand-700 hover:border-brand-700"}`}>
                    {p}%
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Botão flutuante de salvar */}
      <div className="fixed bottom-6 right-6">
        <button onClick={salvar} disabled={salvando}
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all disabled:opacity-60 shadow-2xl">
          <Save size={16} /> {salvando ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>
    </div>
  );
}
