"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  listarResponsaveis, buscarClientes, buscarClientePorId, criarCliente,
  listarCatalogo, criarProposta, gerarPropostaIA,
} from "@/lib/api";
import { Check, ChevronRight, ChevronLeft, User, Building2, Plus, X, Search, Sparkles, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import clsx from "clsx";

// â”€â”€ Tipos â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const STEPS = [
  { n: 1, label: "Cliente" },
  { n: 2, label: "ReuniÃ£o" },
  { n: 3, label: "ServiÃ§os" },
  { n: 4, label: "ResponsÃ¡veis" },
  { n: 5, label: "HonorÃ¡rios" },
  { n: 6, label: "ÃŠxito" },
  { n: 7, label: "RevisÃ£o" },
];

const ESTADOS_BR = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG",
  "PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

const AREAS = [
  "Multi-ServiÃ§os","SaÃºde","Empresarial","TributÃ¡ria","SucessÃµes","CÃ­vel",
  "Trabalhista","Contratual","Familiar","PrevidenciÃ¡rio","Administrativo","Criminal","Outro"
];

const MODALIDADES = [
  { val: "presencial",       label: "Presencial" },
  { val: "telefone",         label: "Telefone" },
  { val: "whatsapp",         label: "WhatsApp" },
  { val: "videoconferencia", label: "VideoconferÃªncia" },
  { val: "email",            label: "E-mail" },
  { val: "outro",            label: "Outro" },
];

const FORMAS_PAGAMENTO = [
  { val: "pix",          label: "PIX" },
  { val: "boleto",       label: "Boleto" },
  { val: "cartao",       label: "CartÃ£o" },
  { val: "transferencia", label: "TransferÃªncia" },
  { val: "outro",        label: "Outra" },
];

const PERCENTUAIS_EXITO = [10, 15, 20, 25, 30, 35, 40, 45, 50];

const BASES_CALCULO = [
  { val: "proveito_economico", label: "Proveito econÃ´mico obtido" },
  { val: "valor_recebido",    label: "Valor efetivamente recebido" },
  { val: "economia_obtida",   label: "Economia tributÃ¡ria ou financeira" },
  { val: "reducao_divida",    label: "ReduÃ§Ã£o de dÃ­vida" },
  { val: "valor_compensado",  label: "Valor compensado" },
  { val: "valor_recuperado",  label: "Valor recuperado ou restituÃ­do" },
  { val: "valor_condenacao",  label: "Valor da condenaÃ§Ã£o" },
  { val: "valor_acordo",      label: "Valor do acordo" },
  { val: "outro",             label: "Outro (descrever)" },
];

const hoje = () => new Date().toISOString().split("T")[0];
const em5dias = () => {
  const d = new Date(); d.setDate(d.getDate() + 5);
  return d.toISOString().split("T")[0];
};

// â”€â”€ Componente principal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function NovaPropostaContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState<Step>(1);
  const [salvando, setSalvando] = useState(false);
  const [gerandoIA, setGerandoIA] = useState(false);
  const [iaGerada, setIaGerada] = useState(false);

  // Step 1 â€” Cliente
  const [clienteExistente, setClienteExistente] = useState<any>(null);
  const [modoCliente, setModoCliente] = useState<"buscar" | "novo-pf" | "novo-pj">("buscar");
  const [buscaCliente, setBuscaCliente] = useState("");
  const [resultadosBusca, setResultadosBusca] = useState<any[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [clienteForm, setClienteForm] = useState<Record<string, any>>({ tipo_pessoa: "pf" });

  // Step 2 â€” ReuniÃ£o
  const [reuniao, setReuniao] = useState({
    data_reuniao: hoje(),
    modalidade_reuniao: "presencial",
    participantes_internos: "",
    participantes_cliente: "",
    tipo_proposta: "especifico",
    area_juridica: "",
    resumo_demanda: "",
  });

  // Step 3 â€” ServiÃ§os
  const [catalogoServicos, setCatalogoServicos] = useState<any[]>([]);
  const [servicosSelecionados, setServicosSelecionados] = useState<any[]>([]);
  const [servicoLivre, setServicoLivre] = useState({ nome: "", descricao: "", area: "" });

  // Step 4 â€” ResponsÃ¡veis
  const [responsaveisDisponiveis, setResponsaveisDisponiveis] = useState<any[]>([]);
  const [responsaveisSelecionados, setResponsaveisSelecionados] = useState<{ id: string; principal: boolean }[]>([]);

  // Step 5 â€” HonorÃ¡rios
  const [pagamentos, setPagamentos] = useState<any[]>([]);
  const [novoPgto, setNovoPgto] = useState({
    descricao: "Entrada",
    valor: "",
    data_vencimento: em5dias(),
    forma_pagamento: "pix",
  });

  // Step 6 â€” ÃŠxito
  const [exito, setExito] = useState({
    tem_exito: true,
    percentual: 30,
    base_calculo: "proveito_economico",
    base_calculo_descricao: "",
    justificativa_interna: "",
    texto_personalizado: "",
  });

  // HonorÃ¡rios recorrentes
  const [recorrente, setRecorrente] = useState({
    tem_recorrente: false,
    valor_mensal: "",
    dia_vencimento: "10",
    forma_pagamento: "pix",
    observacao: "",
  });

  // Step 7 â€” RevisÃ£o
  const [obs, setObs] = useState({
    observacoes_internas: "",
    observacoes_cliente: "",
    data_validade: em5dias(),
    escopo_servicos: "",
    itens_nao_incluidos: "",
    documentos_necessarios: "",
  });

  useEffect(() => {
    listarResponsaveis().then(r => setResponsaveisDisponiveis(r.data));
    listarCatalogo().then(r => setCatalogoServicos(r.data));

    // PrÃ©-carregar cliente se vier da pÃ¡gina do cliente (?cliente_id=xxx)
    const clienteId = params.get("cliente_id");
    if (clienteId) {
      buscarClientePorId(clienteId)
        .then(r => {
          setClienteExistente(r.data);
          setModoCliente("buscar");
        })
        .catch(() => {});
    }
  }, []);

  // â”€â”€ Step 1: busca de cliente â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const pesquisarCliente = async () => {
    if (buscaCliente.length < 2) return;
    setBuscando(true);
    try {
      const r = await buscarClientes(buscaCliente);
      setResultadosBusca(r.data);
    } finally { setBuscando(false); }
  };

  const selecionarCliente = (c: any) => {
    setClienteExistente(c);
    setModoCliente("buscar");
    setResultadosBusca([]);
  };

  const criarNovoCliente = async () => {
    setSalvando(true);
    try {
      const r = await criarCliente({ ...clienteForm, tipo_pessoa: modoCliente === "novo-pj" ? "pj" : "pf" });
      setClienteExistente(r.data);
      setModoCliente("buscar");
      toast.success("Cliente cadastrado!");
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro ao cadastrar cliente");
    } finally { setSalvando(false); }
  };

  // â”€â”€ Step 3: serviÃ§os â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const toggleServicoCatalogo = (s: any) => {
    const existe = servicosSelecionados.find(x => x.catalogo_servico_id === s.id);
    if (existe) {
      setServicosSelecionados(prev => prev.filter(x => x.catalogo_servico_id !== s.id));
    } else {
      setServicosSelecionados(prev => [...prev, {
        catalogo_servico_id: s.id,
        nome_servico: s.nome,
        descricao: s.descricao_cliente || "",
        area_juridica: s.area_juridica,
        tipo_servico: s.tipo_servico,
        ordem: prev.length,
      }]);
    }
  };

  const adicionarServicoLivre = () => {
    if (!servicoLivre.nome.trim()) return;
    setServicosSelecionados(prev => [...prev, {
      catalogo_servico_id: null,
      nome_servico: servicoLivre.nome,
      descricao: servicoLivre.descricao,
      area_juridica: servicoLivre.area,
      tipo_servico: "especifico",
      ordem: prev.length,
    }]);
    setServicoLivre({ nome: "", descricao: "", area: "" });
  };

  // â”€â”€ Step 4: responsÃ¡veis â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const toggleResponsavel = (id: string) => {
    const existe = responsaveisSelecionados.find(r => r.id === id);
    if (existe) {
      setResponsaveisSelecionados(prev => prev.filter(r => r.id !== id));
    } else {
      setResponsaveisSelecionados(prev => [...prev, {
        id, principal: prev.length === 0,
      }]);
    }
  };

  const definirPrincipal = (id: string) => {
    setResponsaveisSelecionados(prev => prev.map(r => ({ ...r, principal: r.id === id })));
  };

  // â”€â”€ Step 5: pagamentos â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const adicionarPagamento = () => {
    if (!novoPgto.valor) return;
    setPagamentos(prev => [...prev, {
      numero_parcela: prev.length + 1,
      ...novoPgto,
      valor: parseFloat(novoPgto.valor),
    }]);
    const prox = new Date(novoPgto.data_vencimento);
    prox.setMonth(prox.getMonth() + 1);
    setNovoPgto(prev => ({
      ...prev,
      descricao: `${pagamentos.length + 2}Âª parcela`,
      valor: "",
      data_vencimento: prox.toISOString().split("T")[0],
    }));
  };

  const removerPagamento = (i: number) => {
    setPagamentos(prev => prev.filter((_, idx) => idx !== i).map((p, idx) => ({ ...p, numero_parcela: idx + 1 })));
  };

  // â”€â”€ Salvar proposta â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const salvar = async () => {
    if (!clienteExistente) { toast.error("Selecione ou cadastre o cliente."); return; }
    if (servicosSelecionados.length === 0) { toast.error("Adicione pelo menos um serviÃ§o."); return; }
    if (responsaveisSelecionados.length === 0) { toast.error("Selecione pelo menos um responsÃ¡vel."); return; }

    setSalvando(true);
    try {
      const payload = {
        cliente_id: clienteExistente.id,
        ...reuniao,
        ...obs,
        responsaveis: responsaveisSelecionados.map(r => ({
          responsavel_id: r.id,
          eh_principal: r.principal,
        })),
        servicos: servicosSelecionados,
        pagamentos: pagamentos.map((p, i) => ({ ...p, numero_parcela: i + 1 })),
        honorario_exito: exito,
        honorario_recorrente: recorrente.tem_recorrente ? {
          ...recorrente,
          valor_mensal: parseFloat(recorrente.valor_mensal) || 0,
          dia_vencimento: parseInt(recorrente.dia_vencimento) || 10,
        } : { tem_recorrente: false },
      };
      const r = await criarProposta(payload);
      toast.success("Proposta criada com sucesso!");
      router.push(`/propostas/${r.data.id}`);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro ao criar proposta");
    } finally { setSalvando(false); }
  };

  // â”€â”€ GeraÃ§Ã£o com IA â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const gerarComIA = async () => {
    if (!reuniao.area_juridica && !reuniao.resumo_demanda) {
      toast.error("Preencha pelo menos a Ã¡rea jurÃ­dica ou o resumo da demanda antes de gerar com IA.");
      return;
    }
    setGerandoIA(true);
    const tid = toast.loading("Gerando proposta com IA... Aguarde alguns segundos.", { duration: 60000 });
    try {
      const r = await gerarPropostaIA({
        area_juridica: reuniao.area_juridica || "Geral",
        servico_descricao: reuniao.resumo_demanda || "",
        tipo_pessoa: clienteExistente?.tipo_pessoa || "pj",
        tipo_proposta: reuniao.tipo_proposta,
        contexto_extra: [
          reuniao.participantes_internos && `Participantes internos: ${reuniao.participantes_internos}`,
          reuniao.participantes_cliente && `Participantes do cliente: ${reuniao.participantes_cliente}`,
          reuniao.modalidade_reuniao && `Modalidade: ${reuniao.modalidade_reuniao}`,
        ].filter(Boolean).join(". "),
      });

      const gerado = r.data;

      // Atualiza o resumo com versÃ£o enriquecida pela IA
      setReuniao(p => ({ ...p, resumo_demanda: gerado.resumo_demanda || p.resumo_demanda }));

      // Preenche os campos de revisÃ£o (step 7)
      setObs(p => ({
        ...p,
        escopo_servicos:        gerado.escopo_servicos        || p.escopo_servicos,
        itens_nao_incluidos:    gerado.itens_nao_incluidos     || p.itens_nao_incluidos,
        documentos_necessarios: gerado.documentos_necessarios  || p.documentos_necessarios,
        observacoes_cliente:    gerado.observacoes_cliente     || p.observacoes_cliente,
      }));

      // Preenche o texto de Ãªxito se gerado
      if (gerado.texto_exito) {
        setExito(p => ({ ...p, texto_personalizado: gerado.texto_exito }));
      }

      // Sugere serviÃ§o com base na descriÃ§Ã£o gerada
      if (gerado.descricao_servico && servicosSelecionados.length === 0) {
        const nomeServico = reuniao.area_juridica
          ? `ServiÃ§os JurÃ­dicos â€” ${reuniao.area_juridica}`
          : "ServiÃ§os JurÃ­dicos Especializados";
        setServicosSelecionados([{
          catalogo_servico_id: null,
          nome_servico: nomeServico,
          descricao: gerado.descricao_servico,
          area_juridica: reuniao.area_juridica,
          tipo_servico: reuniao.tipo_proposta === "empresarial" ? "recorrente" : "especifico",
          ordem: 0,
        }]);
      }

      setIaGerada(true);
      toast.dismiss(tid);
      toast.success("Proposta gerada com sucesso! Revise os textos antes de finalizar.", { duration: 5000 });
    } catch (e: any) {
      toast.dismiss(tid);
      toast.error(e.response?.data?.detail || "Erro ao gerar com IA. Tente novamente.");
    } finally {
      setGerandoIA(false);
    }
  };

  // â”€â”€ NavegaÃ§Ã£o â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const avancar = () => {
    if (step === 1 && !clienteExistente) {
      toast.error("Selecione ou cadastre o cliente para continuar.");
      return;
    }
    if (step < 7) setStep(s => (s + 1) as Step);
  };
  const voltar = () => { if (step > 1) setStep(s => (s - 1) as Step); };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* TÃ­tulo */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-brand-900">Nova Proposta Comercial</h1>
        <p className="text-gray-500 text-xs mt-0.5">N.H. BrandÃ£o Advocacia â€” Proposta de HonorÃ¡rios</p>
      </div>

      {/* Barra de progresso */}
      <div className="flex items-center gap-1 mb-8 overflow-x-auto pb-2">
        {STEPS.map(s => (
          <div key={s.n} className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => s.n < step && setStep(s.n as Step)}
              className={clsx(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all",
                step === s.n && "bg-brand-700 text-white shadow-sm",
                step > s.n  && "bg-green-100 text-green-700 cursor-pointer hover:bg-green-200",
                step < s.n  && "bg-gray-100 text-gray-400",
              )}>
              {step > s.n ? <Check size={11} /> : <span>{s.n}</span>}
              {s.label}
            </button>
            {s.n < 7 && <ChevronRight size={12} className="text-gray-300 shrink-0" />}
          </div>
        ))}
      </div>

      {/* ConteÃºdo do step */}
      <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-6 min-h-[400px]">

        {/* â”€â”€ STEP 1: CLIENTE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === 1 && (
          <div>
            <h2 className="font-bold text-brand-900 mb-4">IdentificaÃ§Ã£o do Cliente</h2>

            {clienteExistente ? (
              <div className="bg-brand-50 border border-brand-300 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    {clienteExistente.tipo_pessoa === "pj"
                      ? <Building2 size={16} className="text-brand-700" />
                      : <User size={16} className="text-brand-300" />}
                    <span className="font-bold text-brand-900 text-sm">{clienteExistente.nome_display}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{clienteExistente.documento_display}</p>
                </div>
                <button onClick={() => setClienteExistente(null)}
                  className="p-1.5 hover:bg-red-50 rounded-lg transition-colors">
                  <X size={16} className="text-red-500" />
                </button>
              </div>
            ) : (
              <>
                {/* Busca */}
                {modoCliente === "buscar" && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          value={buscaCliente}
                          onChange={e => setBuscaCliente(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && pesquisarCliente()}
                          placeholder="Buscar por nome, CPF ou CNPJ..."
                          className="w-full pl-8 pr-3 py-2.5 text-sm border border-brand-300 rounded-lg focus:outline-none focus:border-brand-700"
                        />
                      </div>
                      <button onClick={pesquisarCliente} className="px-4 py-2.5 bg-brand-700 text-white rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all">
                        Buscar
                      </button>
                    </div>

                    {resultadosBusca.length > 0 && (
                      <div className="border border-brand-300 rounded-xl overflow-hidden">
                        {resultadosBusca.map(c => (
                          <div key={c.id} onClick={() => selecionarCliente(c)}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-brand-50 cursor-pointer border-b last:border-0 transition-colors">
                            {c.tipo_pessoa === "pj" ? <Building2 size={15} className="text-brand-700" /> : <User size={15} className="text-brand-300" />}
                            <div>
                              <p className="text-sm font-semibold text-brand-900">{c.nome_display}</p>
                              <p className="text-xs text-gray-400">{c.documento_display}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-3 pt-2">
                      <button onClick={() => setModoCliente("novo-pf")}
                        className="flex items-center gap-2 border border-brand-300 hover:border-brand-700 text-brand-700 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all">
                        <Plus size={15} /> Nova Pessoa FÃ­sica
                      </button>
                      <button onClick={() => setModoCliente("novo-pj")}
                        className="flex items-center gap-2 border border-brand-300 hover:border-brand-700 text-brand-700 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all">
                        <Plus size={15} /> Nova Pessoa JurÃ­dica
                      </button>
                    </div>
                  </div>
                )}

                {/* FormulÃ¡rio PF */}
                {modoCliente === "novo-pf" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                      <button onClick={() => setModoCliente("buscar")} className="text-xs text-brand-700 hover:underline">â† Voltar</button>
                      <h3 className="font-semibold text-brand-900 text-sm">Cadastrar Pessoa FÃ­sica</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        { key: "nome_completo", label: "Nome completo *", type: "text", required: true },
                        { key: "cpf",           label: "CPF *",           type: "text", required: true },
                        { key: "email",         label: "E-mail",          type: "email" },
                        { key: "whatsapp",      label: "WhatsApp",        type: "text" },
                        { key: "profissao",     label: "ProfissÃ£o",       type: "text" },
                        { key: "estado_civil",  label: "Estado civil",    type: "text" },
                        { key: "rg",            label: "RG",              type: "text" },
                        { key: "data_nascimento", label: "Data nasc.",    type: "date" },
                        { key: "endereco",      label: "EndereÃ§o",        type: "text", col2: true },
                        { key: "cidade",        label: "Cidade",          type: "text" },
                      ].map(f => (
                        <div key={f.key} className={f.col2 ? "md:col-span-2" : ""}>
                          <label className="block text-xs font-semibold text-brand-900 mb-1">{f.label}</label>
                          <input type={f.type}
                            value={clienteForm[f.key] || ""}
                            onChange={e => setClienteForm(p => ({ ...p, [f.key]: e.target.value }))}
                            className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                          />
                        </div>
                      ))}
                      <div>
                        <label className="block text-xs font-semibold text-brand-900 mb-1">Estado</label>
                        <select value={clienteForm.estado || ""} onChange={e => setClienteForm(p => ({ ...p, estado: e.target.value }))}
                          className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700">
                          <option value="">â€”</option>
                          {ESTADOS_BR.map(e => <option key={e} value={e}>{e}</option>)}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-brand-900 mb-1">ObservaÃ§Ãµes internas</label>
                      <textarea rows={2} value={clienteForm.observacoes_internas || ""}
                        onChange={e => setClienteForm(p => ({ ...p, observacoes_internas: e.target.value }))}
                        className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
                    </div>
                    <button onClick={criarNovoCliente} disabled={salvando}
                      className="bg-brand-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all disabled:opacity-60">
                      {salvando ? "Salvando..." : "Cadastrar Cliente"}
                    </button>
                  </div>
                )}

                {/* FormulÃ¡rio PJ */}
                {modoCliente === "novo-pj" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                      <button onClick={() => setModoCliente("buscar")} className="text-xs text-brand-700 hover:underline">â† Voltar</button>
                      <h3 className="font-semibold text-brand-900 text-sm">Cadastrar Pessoa JurÃ­dica</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        { key: "razao_social",       label: "RazÃ£o social *",        col2: true },
                        { key: "cnpj",               label: "CNPJ *" },
                        { key: "nome_fantasia",      label: "Nome fantasia" },
                        { key: "email",              label: "E-mail" },
                        { key: "whatsapp",           label: "WhatsApp" },
                        { key: "representante_legal", label: "Representante legal *" },
                        { key: "cpf_representante",  label: "CPF do representante" },
                        { key: "cargo_representante", label: "Cargo" },
                        { key: "ramo_atividade",     label: "Ramo de atividade" },
                        { key: "endereco",           label: "EndereÃ§o",               col2: true },
                        { key: "cidade",             label: "Cidade" },
                      ].map(f => (
                        <div key={f.key} className={f.col2 ? "md:col-span-2" : ""}>
                          <label className="block text-xs font-semibold text-brand-900 mb-1">{f.label}</label>
                          <input type="text"
                            value={clienteForm[f.key] || ""}
                            onChange={e => setClienteForm(p => ({ ...p, [f.key]: e.target.value }))}
                            className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                          />
                        </div>
                      ))}
                      <div>
                        <label className="block text-xs font-semibold text-brand-900 mb-1">Estado</label>
                        <select value={clienteForm.estado || ""} onChange={e => setClienteForm(p => ({ ...p, estado: e.target.value }))}
                          className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700">
                          <option value="">â€”</option>
                          {ESTADOS_BR.map(e => <option key={e} value={e}>{e}</option>)}
                        </select>
                      </div>
                    </div>
                    <button onClick={criarNovoCliente} disabled={salvando}
                      className="bg-brand-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all disabled:opacity-60">
                      {salvando ? "Salvando..." : "Cadastrar Cliente"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* â”€â”€ STEP 2: REUNIÃƒO â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === 2 && (
          <div>
            <h2 className="font-bold text-brand-900 mb-4">Dados da ReuniÃ£o e Demanda</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-brand-900 mb-1">Data da reuniÃ£o</label>
                <input type="date" value={reuniao.data_reuniao}
                  onChange={e => setReuniao(p => ({ ...p, data_reuniao: e.target.value }))}
                  className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-900 mb-1">Modalidade</label>
                <select value={reuniao.modalidade_reuniao}
                  onChange={e => setReuniao(p => ({ ...p, modalidade_reuniao: e.target.value }))}
                  className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700">
                  {MODALIDADES.map(m => <option key={m.val} value={m.val}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-900 mb-1">Tipo de proposta</label>
                <div className="flex gap-2">
                  {[
                    { val: "especifico",  label: "ServiÃ§o EspecÃ­fico" },
                    { val: "empresarial", label: "Proposta Empresarial" },
                  ].map(t => (
                    <button key={t.val} onClick={() => setReuniao(p => ({ ...p, tipo_proposta: t.val }))}
                      className={clsx(
                        "flex-1 py-2 rounded-lg text-xs font-semibold border transition-all",
                        reuniao.tipo_proposta === t.val
                          ? "bg-brand-700 text-white border-brand-700"
                          : "border-brand-300 text-brand-700 hover:border-brand-700"
                      )}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-900 mb-1">Ãrea jurÃ­dica principal</label>
                <select value={reuniao.area_juridica}
                  onChange={e => setReuniao(p => ({ ...p, area_juridica: e.target.value }))}
                  className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700">
                  <option value="">Selecionar...</option>
                  {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-brand-900 mb-1">Participantes internos</label>
                <input type="text" value={reuniao.participantes_internos}
                  onChange={e => setReuniao(p => ({ ...p, participantes_internos: e.target.value }))}
                  placeholder="Ex: Dr. Nelson, Dra. Amanda"
                  className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-brand-900 mb-1">Participantes do cliente</label>
                <input type="text" value={reuniao.participantes_cliente}
                  onChange={e => setReuniao(p => ({ ...p, participantes_cliente: e.target.value }))}
                  placeholder="Ex: JoÃ£o Silva (sÃ³cio)"
                  className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-brand-900 mb-1">Resumo da demanda</label>
                <textarea rows={4} value={reuniao.resumo_demanda}
                  onChange={e => setReuniao(p => ({ ...p, resumo_demanda: e.target.value }))}
                  placeholder="Descreva brevemente o caso e a necessidade do cliente conforme apresentado na reuniÃ£o... A IA irÃ¡ expandir e profissionalizar este texto."
                  className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
              </div>
            </div>

            {/* BotÃ£o de geraÃ§Ã£o com IA */}
            <div className={clsx(
              "mt-5 rounded-xl border-2 p-5 transition-all",
              iaGerada
                ? "border-green-400 bg-green-50"
                : "border-brand-300/50 bg-brand-50"
            )}>
              <div className="flex items-start gap-4">
                <div className={clsx(
                  "p-3 rounded-xl shrink-0",
                  iaGerada ? "bg-green-100" : "bg-brand-700"
                )}>
                  {iaGerada
                    ? <Check size={22} className="text-green-700" />
                    : <Sparkles size={22} className="text-white" />
                  }
                </div>
                <div className="flex-1">
                  <h3 className={clsx(
                    "font-bold text-sm mb-1",
                    iaGerada ? "text-green-800" : "text-brand-900"
                  )}>
                    {iaGerada ? "Proposta gerada com IA âœ“" : "Gerar proposta com InteligÃªncia Artificial"}
                  </h3>
                  <p className="text-xs text-gray-600 mb-3">
                    {iaGerada
                      ? "Os textos foram preenchidos automaticamente. Revise e ajuste conforme necessÃ¡rio antes de finalizar."
                      : "Com base na Ã¡rea jurÃ­dica e no resumo acima, a IA irÃ¡ gerar automaticamente: escopo dos serviÃ§os, documentos necessÃ¡rios, textos institucionais e honorÃ¡rios de Ãªxito â€” tudo dentro do padrÃ£o do escritÃ³rio NHB."
                    }
                  </p>
                  {!iaGerada && (
                    <button
                      onClick={gerarComIA}
                      disabled={gerandoIA || (!reuniao.area_juridica && !reuniao.resumo_demanda)}
                      className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm disabled:opacity-50"
                    >
                      {gerandoIA
                        ? <><Loader2 size={15} className="animate-spin" /> Gerando proposta...</>
                        : <><Sparkles size={15} /> Gerar proposta com IA</>
                      }
                    </button>
                  )}
                  {iaGerada && (
                    <button
                      onClick={() => { setIaGerada(false); gerarComIA(); }}
                      disabled={gerandoIA}
                      className="flex items-center gap-2 border border-green-400 text-green-700 hover:bg-green-100 px-4 py-2 rounded-lg text-xs font-semibold transition-all"
                    >
                      <Sparkles size={13} /> Regerar com IA
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* â”€â”€ STEP 3: SERVIÃ‡OS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === 3 && (
          <div>
            <h2 className="font-bold text-brand-900 mb-1">ServiÃ§os Propostos</h2>
            <p className="text-xs text-gray-500 mb-4">
              Selecione do catÃ¡logo ou adicione serviÃ§os personalizados.
              {reuniao.tipo_proposta === "empresarial" && " Proposta empresarial â€” mÃºltiplas Ã¡reas permitidas."}
            </p>

            {/* ServiÃ§os selecionados */}
            {servicosSelecionados.length > 0 && (
              <div className="mb-4 space-y-2">
                {servicosSelecionados.map((s, i) => (
                  <div key={i} className="flex items-center gap-3 bg-brand-50 border border-brand-300 rounded-lg px-3 py-2">
                    <Check size={14} className="text-brand-700 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-brand-900 truncate">{s.nome_servico}</p>
                      {s.area_juridica && <p className="text-xs text-brand-700">{s.area_juridica}</p>}
                    </div>
                    <button onClick={() => setServicosSelecionados(prev => prev.filter((_, idx) => idx !== i))}
                      className="p-1 hover:bg-red-50 rounded transition-colors">
                      <X size={13} className="text-red-500" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* CatÃ¡logo */}
            <div className="mb-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Do CatÃ¡logo</p>
              <div className="grid gap-2 max-h-60 overflow-y-auto pr-1">
                {catalogoServicos.map(s => {
                  const selecionado = servicosSelecionados.some(x => x.catalogo_servico_id === s.id);
                  return (
                    <div key={s.id} onClick={() => toggleServicoCatalogo(s)}
                      className={clsx(
                        "flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all",
                        selecionado ? "bg-brand-50 border-brand-700" : "bg-white border-brand-300/50 hover:border-brand-300"
                      )}>
                      <div className={clsx("w-4 h-4 mt-0.5 rounded border-2 flex items-center justify-center shrink-0 transition-all",
                        selecionado ? "bg-brand-700 border-brand-700" : "border-brand-300")}>
                        {selecionado && <Check size={10} className="text-white" />}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-brand-900">{s.nome}</p>
                        <div className="flex gap-2 mt-0.5">
                          <span className="text-[10px] bg-brand-50 text-brand-700 px-1.5 rounded-full">{s.area_juridica}</span>
                          <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 rounded-full capitalize">{s.tipo_servico}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ServiÃ§o livre */}
            <div className="border-t border-brand-300/30 pt-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">ServiÃ§o Personalizado</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input type="text" value={servicoLivre.nome} onChange={e => setServicoLivre(p => ({ ...p, nome: e.target.value }))}
                  placeholder="Nome do serviÃ§o"
                  className="border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                <input type="text" value={servicoLivre.area} onChange={e => setServicoLivre(p => ({ ...p, area: e.target.value }))}
                  placeholder="Ãrea jurÃ­dica"
                  className="border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                <button onClick={adicionarServicoLivre}
                  className="flex items-center gap-1.5 bg-brand-700 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all">
                  <Plus size={14} /> Adicionar
                </button>
              </div>
              <textarea rows={2} value={servicoLivre.descricao}
                onChange={e => setServicoLivre(p => ({ ...p, descricao: e.target.value }))}
                placeholder="DescriÃ§Ã£o (opcional)"
                className="mt-2 w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
            </div>
          </div>
        )}

        {/* â”€â”€ STEP 4: RESPONSÃVEIS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === 4 && (
          <div>
            <h2 className="font-bold text-brand-900 mb-1">ResponsÃ¡veis pela Proposta</h2>
            <p className="text-xs text-gray-500 mb-4">Selecione um ou mais responsÃ¡veis. Marque o responsÃ¡vel principal.</p>
            <div className="space-y-3">
              {responsaveisDisponiveis.map(r => {
                const sel = responsaveisSelecionados.find(x => x.id === r.id);
                return (
                  <div key={r.id}
                    className={clsx(
                      "flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all",
                      sel ? "bg-brand-50 border-brand-700" : "bg-white border-brand-300/50 hover:border-brand-300"
                    )}
                    onClick={() => toggleResponsavel(r.id)}>
                    <div className={clsx("w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all",
                      sel ? "bg-brand-700 border-brand-700" : "border-brand-300")}>
                      {sel && <Check size={12} className="text-white" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm text-brand-900">{r.nome}</p>
                      <p className="text-xs text-gray-500">{r.oab}</p>
                    </div>
                    {sel && (
                      <button onClick={e => { e.stopPropagation(); definirPrincipal(r.id); }}
                        className={clsx(
                          "px-3 py-1 rounded-full text-xs font-semibold border transition-all",
                          sel.principal
                            ? "bg-brand-700 text-white border-brand-700"
                            : "border-brand-300 text-brand-700 hover:border-brand-700"
                        )}>
                        {sel.principal ? "Principal â˜…" : "Definir como principal"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* â”€â”€ STEP 5: HONORÃRIOS INICIAIS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === 5 && (
          <div>
            <h2 className="font-bold text-brand-900 mb-1">HonorÃ¡rios Iniciais</h2>
            <p className="text-xs text-gray-500 mb-4">Defina as parcelas, valores e vencimentos.</p>

            {/* Parcelas adicionadas */}
            {pagamentos.length > 0 && (
              <div className="mb-4 overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-brand-900 text-white">
                      <th className="px-3 py-2 text-left rounded-tl-lg">NÂº</th>
                      <th className="px-3 py-2 text-left">DescriÃ§Ã£o</th>
                      <th className="px-3 py-2 text-right">Valor</th>
                      <th className="px-3 py-2 text-center">Vencimento</th>
                      <th className="px-3 py-2 text-center">Pagamento</th>
                      <th className="px-3 py-2 rounded-tr-lg"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagamentos.map((p, i) => (
                      <tr key={i} className={i % 2 === 0 ? "bg-brand-50" : "bg-white"}>
                        <td className="px-3 py-2">{p.numero_parcela}</td>
                        <td className="px-3 py-2">{p.descricao}</td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(p.valor)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {p.data_vencimento ? new Date(p.data_vencimento + "T12:00").toLocaleDateString("pt-BR") : "â€”"}
                        </td>
                        <td className="px-3 py-2 text-center capitalize">{p.forma_pagamento || "â€”"}</td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => removerPagamento(i)} className="text-red-400 hover:text-red-600">
                            <X size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-brand-900 text-white font-bold">
                      <td colSpan={2} className="px-3 py-2 rounded-bl-lg text-xs">Total</td>
                      <td className="px-3 py-2 text-right text-xs">
                        {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                          pagamentos.reduce((a, p) => a + p.valor, 0)
                        )}
                      </td>
                      <td colSpan={3} className="rounded-br-lg"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Adicionar parcela */}
            <div className="bg-brand-50 border border-brand-300/50 rounded-xl p-4">
              <p className="text-xs font-semibold text-brand-900 mb-3">Adicionar parcela</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">DescriÃ§Ã£o</label>
                  <input type="text" value={novoPgto.descricao}
                    onChange={e => setNovoPgto(p => ({ ...p, descricao: e.target.value }))}
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Valor (R$)</label>
                  <input type="number" step="0.01" min="0" value={novoPgto.valor}
                    onChange={e => setNovoPgto(p => ({ ...p, valor: e.target.value }))}
                    placeholder="0,00"
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Vencimento</label>
                  <input type="date" value={novoPgto.data_vencimento}
                    onChange={e => setNovoPgto(p => ({ ...p, data_vencimento: e.target.value }))}
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Forma</label>
                  <select value={novoPgto.forma_pagamento}
                    onChange={e => setNovoPgto(p => ({ ...p, forma_pagamento: e.target.value }))}
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700">
                    {FORMAS_PAGAMENTO.map(f => <option key={f.val} value={f.val}>{f.label}</option>)}
                  </select>
                </div>
              </div>
              <button onClick={adicionarPagamento}
                className="mt-3 flex items-center gap-1.5 bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all">
                <Plus size={14} /> Adicionar Parcela
              </button>
            </div>
          </div>
        )}

        {/* â”€â”€ STEP 6: HONORÃRIOS DE ÃŠXITO + RECORRENTES â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === 6 && (
          <div>
            <h2 className="font-bold text-brand-900 mb-1">HonorÃ¡rios</h2>
            <p className="text-xs text-gray-500 mb-5">Configure honorÃ¡rios recorrentes (mensalidade) e/ou de Ãªxito.</p>

            {/* HonorÃ¡rios Recorrentes */}
            <div className="border border-brand-300/50 rounded-xl p-4 mb-6 bg-brand-50">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-semibold text-sm text-brand-900">HonorÃ¡rios Recorrentes (Mensalidade)</p>
                  <p className="text-xs text-gray-500">Para assessorias contÃ­nuas e atendimento mensal</p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={recorrente.tem_recorrente}
                    onChange={e => setRecorrente(p => ({ ...p, tem_recorrente: e.target.checked }))}
                    className="rounded border-brand-300 text-brand-700" />
                  <span className="text-sm font-medium text-brand-900">Tem mensalidade</span>
                </label>
              </div>
              {recorrente.tem_recorrente && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                  <div className="md:col-span-1">
                    <label className="block text-xs text-gray-500 mb-1">Valor mensal (R$)</label>
                    <input type="number" step="0.01" min="0" value={recorrente.valor_mensal}
                      onChange={e => setRecorrente(p => ({ ...p, valor_mensal: e.target.value }))}
                      placeholder="0,00"
                      className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Dia vencimento</label>
                    <input type="number" min="1" max="31" value={recorrente.dia_vencimento}
                      onChange={e => setRecorrente(p => ({ ...p, dia_vencimento: e.target.value }))}
                      className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Forma de pagamento</label>
                    <select value={recorrente.forma_pagamento}
                      onChange={e => setRecorrente(p => ({ ...p, forma_pagamento: e.target.value }))}
                      className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700">
                      {FORMAS_PAGAMENTO.map(f => <option key={f.val} value={f.val}>{f.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">ObservaÃ§Ã£o</label>
                    <input type="text" value={recorrente.observacao}
                      onChange={e => setRecorrente(p => ({ ...p, observacao: e.target.value }))}
                      placeholder="Opcional"
                      className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                  </div>
                </div>
              )}
            </div>

            <h3 className="font-bold text-brand-900 mb-4">HonorÃ¡rios de ÃŠxito</h3>
            <div className="flex gap-3 mb-6">
              <button onClick={() => setExito(p => ({ ...p, tem_exito: true }))}
                className={clsx("flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all",
                  exito.tem_exito ? "bg-brand-700 text-white border-brand-700" : "border-brand-300 text-brand-700")}>
                Com HonorÃ¡rios de ÃŠxito
              </button>
              <button onClick={() => setExito(p => ({ ...p, tem_exito: false }))}
                className={clsx("flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all",
                  !exito.tem_exito ? "bg-gray-600 text-white border-gray-600" : "border-brand-300 text-gray-600")}>
                Sem HonorÃ¡rios de ÃŠxito
              </button>
            </div>

            {exito.tem_exito && (
              <div className="space-y-5">
                {/* Percentual */}
                <div>
                  <label className="block text-xs font-semibold text-brand-900 mb-2">
                    Percentual de ÃŠxito <span className="text-brand-700">(padrÃ£o: 30%)</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PERCENTUAIS_EXITO.map(p => (
                      <button key={p} onClick={() => setExito(prev => ({ ...prev, percentual: p }))}
                        className={clsx(
                          "px-4 py-2 rounded-lg text-sm font-semibold border transition-all",
                          exito.percentual === p
                            ? "bg-brand-700 text-white border-brand-700"
                            : "border-brand-300 text-brand-700 hover:border-brand-700"
                        )}>
                        {p}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* Base de cÃ¡lculo */}
                <div>
                  <label className="block text-xs font-semibold text-brand-900 mb-1">Base de cÃ¡lculo</label>
                  <select value={exito.base_calculo}
                    onChange={e => setExito(p => ({ ...p, base_calculo: e.target.value }))}
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700">
                    {BASES_CALCULO.map(b => <option key={b.val} value={b.val}>{b.label}</option>)}
                  </select>
                </div>

                {exito.base_calculo === "outro" && (
                  <div>
                    <label className="block text-xs font-semibold text-brand-900 mb-1">DescriÃ§Ã£o da base de cÃ¡lculo</label>
                    <input type="text" value={exito.base_calculo_descricao}
                      onChange={e => setExito(p => ({ ...p, base_calculo_descricao: e.target.value }))}
                      className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                  </div>
                )}

                {exito.percentual !== 30 && (
                  <div>
                    <label className="block text-xs font-semibold text-brand-900 mb-1">
                      Justificativa (percentual diferente do padrÃ£o)
                    </label>
                    <textarea rows={2} value={exito.justificativa_interna}
                      onChange={e => setExito(p => ({ ...p, justificativa_interna: e.target.value }))}
                      placeholder="Justifique o percentual diferente do padrÃ£o de 30%..."
                      className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-brand-900 mb-1">RedaÃ§Ã£o para o PDF (opcional)</label>
                  <textarea rows={3} value={exito.texto_personalizado}
                    onChange={e => setExito(p => ({ ...p, texto_personalizado: e.target.value }))}
                    placeholder="Deixe em branco para usar o texto padrÃ£o do sistema..."
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* â”€â”€ STEP 7: REVISÃƒO â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === 7 && (
          <div>
            <h2 className="font-bold text-brand-900 mb-4">RevisÃ£o e FinalizaÃ§Ã£o</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
              {/* Resumo */}
              <div className="space-y-3 text-sm">
                <div className="bg-brand-50 rounded-xl p-4">
                  <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-2">Cliente</p>
                  <p className="font-bold text-brand-900">{clienteExistente?.nome_display}</p>
                  <p className="text-gray-500 text-xs">{clienteExistente?.documento_display}</p>
                </div>
                <div className="bg-brand-50 rounded-xl p-4">
                  <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-2">ServiÃ§os ({servicosSelecionados.length})</p>
                  {servicosSelecionados.map((s, i) => (
                    <p key={i} className="text-xs text-brand-900">â€¢ {s.nome_servico}</p>
                  ))}
                </div>
                <div className="bg-brand-50 rounded-xl p-4">
                  <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-2">ResponsÃ¡veis</p>
                  {responsaveisSelecionados.map(r => {
                    const resp = responsaveisDisponiveis.find(x => x.id === r.id);
                    return resp ? (
                      <p key={r.id} className="text-xs text-brand-900">
                        {r.principal ? "â˜… " : "â€¢ "}{resp.nome_curto || resp.nome}
                      </p>
                    ) : null;
                  })}
                </div>
                <div className="bg-brand-50 rounded-xl p-4">
                  <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-1">Total de HonorÃ¡rios</p>
                  <p className="font-bold text-xl text-brand-900">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                      pagamentos.reduce((a, p) => a + p.valor, 0)
                    )}
                  </p>
                  {exito.tem_exito && (
                    <p className="text-xs text-brand-700 mt-1">+ {exito.percentual}% de Ãªxito</p>
                  )}
                </div>
              </div>

              {/* Campos finais */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-brand-900 mb-1">Validade da proposta</label>
                  <input type="date" value={obs.data_validade}
                    onChange={e => setObs(p => ({ ...p, data_validade: e.target.value }))}
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-900 mb-1">Escopo da atuaÃ§Ã£o</label>
                  <textarea rows={3} value={obs.escopo_servicos}
                    onChange={e => setObs(p => ({ ...p, escopo_servicos: e.target.value }))}
                    placeholder="Descreva o que estÃ¡ incluÃ­do no escopo..."
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-900 mb-1">Documentos necessÃ¡rios</label>
                  <textarea rows={3} value={obs.documentos_necessarios}
                    onChange={e => setObs(p => ({ ...p, documentos_necessarios: e.target.value }))}
                    placeholder="Liste os documentos que o cliente deve apresentar..."
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-900 mb-1">ObservaÃ§Ãµes ao cliente</label>
                  <textarea rows={2} value={obs.observacoes_cliente}
                    onChange={e => setObs(p => ({ ...p, observacoes_cliente: e.target.value }))}
                    placeholder="AparecerÃ¡ no PDF enviado ao cliente..."
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-900 mb-1">ObservaÃ§Ãµes internas</label>
                  <textarea rows={2} value={obs.observacoes_internas}
                    onChange={e => setObs(p => ({ ...p, observacoes_internas: e.target.value }))}
                    placeholder="Notas internas (nÃ£o aparecem no PDF)..."
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700 resize-none" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* NavegaÃ§Ã£o */}
      <div className="flex items-center justify-between mt-5">
        <button onClick={voltar} disabled={step === 1}
          className="flex items-center gap-2 border border-brand-300 text-brand-700 hover:border-brand-700 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-40">
          <ChevronLeft size={16} /> Voltar
        </button>

        <div className="text-xs text-gray-400">
          Etapa {step} de 7
        </div>

        {step < 7 ? (
          <button onClick={avancar}
            className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm">
            Continuar <ChevronRight size={16} />
          </button>
        ) : (
          <button onClick={salvar} disabled={salvando}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm disabled:opacity-60">
            <Check size={16} /> {salvando ? "Salvando..." : "Criar Proposta"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function NovaPropostaPage() {
  return (
      <Suspense>
        <NovaPropostaContent />
      </Suspense>
  );
}
