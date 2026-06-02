"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { fmtData, fmtDataHora, fmtBRL } from "@/lib/datas";
import {
  buscarProposta, mudarStatusProposta, novaVersaoProposta,
  gerarLinkAceite, pdfUrl,
} from "@/lib/api";
import api from "@/lib/api";
import StatusBadge, { getStatusLabel } from "@/components/ui/StatusBadge";
import {
  ArrowLeft, Download, Send, RefreshCw, Copy,
  CheckCircle, XCircle, Archive, Edit, History, User, FileText,
  MessageCircle, Mail, FileSignature, ScrollText, X as XIcon, Check as CheckIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import clsx from "clsx";

const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const fmt = fmtData;
const fmtHora = fmtDataHora;

const STATUS_ACOES: Record<string, { label: string; status: string; icon: any; cor: string }[]> = {
  rascunho:    [{ label: "Enviar para Revisão",  status: "em_revisao",      icon: Send,        cor: "blue" }],
  em_revisao:  [
    { label: "Aprovar Internamente", status: "aprovada",        icon: CheckCircle, cor: "green" },
    { label: "Voltar a Rascunho",    status: "rascunho",        icon: RefreshCw,   cor: "gray" },
  ],
  aprovada:    [{ label: "Marcar como Enviada", status: "enviada_cliente", icon: Send,        cor: "indigo" }],
  enviada_cliente: [
    { label: "Adequação Solicitada", status: "adequacao_solicitada", icon: RefreshCw, cor: "orange" },
    { label: "Recusar",              status: "recusada",              icon: XCircle,  cor: "red" },
  ],
  adequacao_solicitada: [{ label: "Reenviar (Adequada)", status: "adequada_reenviada", icon: Send, cor: "cyan" }],
  recusada:    [{ label: "Arquivar", status: "arquivada", icon: Archive, cor: "slate" }],
};

export default function PropostaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [proposta, setProposta] = useState<any>(null);
  const [carregando, setCarregando] = useState(true);
  const [linkAceite, setLinkAceite] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [baixandoPDF, setBaixandoPDF] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviarWhatsApp = async () => {
    setEnviando(true);
    try {
      const r = await api.get(`/api/propostas/${id}/mensagem-whatsapp`);
      const { url_whatsapp, whatsapp, mensagem } = r.data;
      if (url_whatsapp) {
        window.open(url_whatsapp, "_blank");
      } else if (mensagem) {
        navigator.clipboard.writeText(mensagem);
        toast.success("Mensagem copiada! Cliente sem WhatsApp cadastrado.");
      }
    } catch {
      toast.error("Erro ao gerar mensagem.");
    } finally { setEnviando(false); }
  };

  const enviarEmail = async () => {
    setEnviando(true);
    try {
      const r = await api.get(`/api/propostas/${id}/mensagem-whatsapp`);
      const { email, assunto_email, mensagem } = r.data;
      if (email) {
        const body = encodeURIComponent(mensagem);
        const subj = encodeURIComponent(assunto_email);
        window.open(`mailto:${email}?subject=${subj}&body=${body}`);
      } else {
        toast.error("Cliente não tem e-mail cadastrado.");
      }
    } catch {
      toast.error("Erro ao gerar e-mail.");
    } finally { setEnviando(false); }
  };

  const [baixandoContrato, setBaixandoContrato] = useState(false);
  const [baixandoProc, setBaixandoProc] = useState(false);
  const [modalProc, setModalProc] = useState(false);
  const [advSel, setAdvSel] = useState({ nelson: true, joao: false, diego: false, amanda: false });

  const baixarProcuracao = async () => {
    setBaixandoProc(true);
    setModalProc(false);
    try {
      const ids = Object.entries(advSel).filter(([,v]) => v).map(([k]) => k).join(",") || "nelson";
      const token = localStorage.getItem("nhb_token");
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const r = await fetch(`${API_URL}/api/propostas/${id}/procuracao?advogados=${ids}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url; a.download = `Procuracao_${proposta?.numero || id}.pdf`;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
    } catch {
      toast.error("Erro ao gerar procuração.");
    } finally { setBaixandoProc(false); }
  };

  const baixarContrato = async () => {
    setBaixandoContrato(true);
    try {
      const token = localStorage.getItem("nhb_token");
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const r = await fetch(`${API_URL}/api/propostas/${id}/contrato`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url;
      a.download = `Contrato_${proposta?.numero || id}_V${proposta?.versao_atual || 1}.pdf`;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
    } catch {
      toast.error("Erro ao gerar contrato.");
    } finally { setBaixandoContrato(false); }
  };

  const baixarPDF = async () => {
    setBaixandoPDF(true);
    try {
      const token = localStorage.getItem("nhb_token");
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const r = await fetch(`${API_URL}/api/propostas/${id}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) throw new Error("Erro ao gerar PDF");
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Proposta_${proposta?.numero || id}_V${proposta?.versao_atual || 1}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Erro ao gerar PDF. Tente novamente.");
    } finally {
      setBaixandoPDF(false);
    }
  };

  const carregar = async () => {
    try {
      const r = await buscarProposta(id);
      setProposta(r.data);
    } catch {
      toast.error("Proposta não encontrada");
      router.replace("/propostas");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => { carregar(); }, [id]);

  const mudarStatus = async (status: string) => {
    setAtualizando(true);
    try {
      await mudarStatusProposta(id, status);
      toast.success(`Status atualizado: ${getStatusLabel(status)}`);
      carregar();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro");
    } finally {
      setAtualizando(false); }
  };

  const gerarLink = async () => {
    try {
      const r = await gerarLinkAceite(id);
      setLinkAceite(r.data.link);
      toast.success("Link de aceite gerado!");
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Não foi possível gerar o link.");
    }
  };

  const copiarLink = () => {
    if (linkAceite) {
      navigator.clipboard.writeText(linkAceite);
      toast.success("Link copiado!");
    }
  };

  const criarNovaVersao = async () => {
    if (!confirm("Criar nova versão desta proposta?")) return;
    setAtualizando(true);
    try {
      await novaVersaoProposta(id);
      toast.success("Nova versão criada. Validade renovada por 5 dias.");
      carregar();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro");
    } finally { setAtualizando(false); }
  };

  if (carregando) return <div className="p-10 text-center text-gray-400">Carregando...</div>;
  if (!proposta) return null;

  const acoes = STATUS_ACOES[proposta.status] || [];
  const totalHonorarios = proposta.pagamentos?.reduce((acc: number, p: any) => acc + p.valor, 0) || 0;

  return (
    <>
    <div className="p-6 max-w-5xl mx-auto">
      {/* Breadcrumb e header */}
      <div className="flex items-start gap-4 mb-6">
        <button onClick={() => router.back()} className="mt-1 p-1.5 hover:bg-brand-300/30 rounded-lg transition-colors">
          <ArrowLeft size={18} className="text-brand-700" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-brand-900">{proposta.numero}</h1>
            <span className="text-gray-400 text-sm">Versão {proposta.versao_atual}</span>
            <StatusBadge status={proposta.status} />
          </div>
          <p className="text-gray-500 text-sm mt-1">{proposta.cliente?.nome_display}</p>
        </div>

        {/* Ações */}
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button onClick={baixarPDF} disabled={baixandoPDF}
            className="flex items-center gap-1.5 bg-brand-700 hover:bg-brand-900 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-60">
            <Download size={14} /> {baixandoPDF ? "Gerando..." : "PDF"}
          </button>
          <button onClick={enviarWhatsApp} disabled={enviando}
            title="Enviar por WhatsApp"
            className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-60">
            <MessageCircle size={14} /> WhatsApp
          </button>
          <button onClick={enviarEmail} disabled={enviando}
            title="Enviar por E-mail"
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-60">
            <Mail size={14} /> E-mail
          </button>
          {proposta.status === "aceita" && (
            <>
              <button onClick={baixarContrato} disabled={baixandoContrato}
                title="Gerar Contrato de Honorários"
                className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-60">
                <FileSignature size={14} /> {baixandoContrato ? "Gerando..." : "Contrato"}
              </button>
              <button onClick={() => setModalProc(true)} disabled={baixandoProc}
                title="Gerar Procuração"
                className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-60">
                <ScrollText size={14} /> {baixandoProc ? "Gerando..." : "Procuração"}
              </button>
            </>
          )}
          <Link href={`/propostas/${id}/historico`}
            className="flex items-center gap-1.5 border border-brand-300 hover:border-brand-700 text-brand-700 px-3 py-2 rounded-lg text-xs font-semibold transition-all">
            <History size={14} /> Histórico
          </Link>
          {proposta.status !== "aceita" && (
            <>
              <Link href={`/propostas/${id}/editar`}
                className="flex items-center gap-1.5 border border-brand-700 bg-brand-50 text-brand-700 hover:bg-brand-700 hover:text-white px-3 py-2 rounded-lg text-xs font-semibold transition-all">
                <Edit size={14} /> Editar
              </Link>
              <button onClick={criarNovaVersao}
                className="flex items-center gap-1.5 border border-brand-300 hover:border-brand-700 text-brand-700 px-3 py-2 rounded-lg text-xs font-semibold transition-all">
                <RefreshCw size={14} /> Nova Versão
              </button>
            </>
          )}
        </div>
      </div>

      {/* Barra de status — sempre visível */}
      <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-4 mb-5 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Status atual:</span>
          <StatusBadge status={proposta.status} />
        </div>

        <div className="flex items-center gap-2 ml-auto flex-wrap">
          {/* Seletor de status */}
          {proposta.status !== "aceita" && proposta.status !== "arquivada" && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Alterar para:</span>
              <select
                disabled={atualizando}
                defaultValue=""
                onChange={async (e) => {
                  if (!e.target.value) return;
                  const novoStatus = e.target.value;
                  e.target.value = "";
                  await mudarStatus(novoStatus);
                }}
                className="border border-brand-300 rounded-lg px-3 py-1.5 text-xs font-medium text-brand-900 bg-white focus:outline-none focus:border-brand-700 cursor-pointer disabled:opacity-60"
              >
                <option value="">Selecionar...</option>
                <option value="rascunho">Rascunho</option>
                <option value="em_revisao">Em Revisão</option>
                <option value="aprovada">Aprovada internamente</option>
                <option value="enviada_cliente">Enviada ao Cliente</option>
                <option value="visualizada">Visualizada pelo Cliente</option>
                <option value="aceita">Aceita</option>
                <option value="adequacao_solicitada">Adequação Solicitada</option>
                <option value="adequada_reenviada">Adequada e Reenviada</option>
                <option value="recusada">Recusada</option>
                <option value="cancelada">Cancelada</option>
                <option value="arquivada">Arquivada</option>
              </select>
              {atualizando && <span className="text-xs text-gray-400">Salvando...</span>}
            </div>
          )}

          {/* Link de aceite */}
          {(proposta.status === "enviada_cliente" || proposta.status === "adequada_reenviada") && (
            <button onClick={gerarLink}
              className="flex items-center gap-1.5 bg-brand-700 text-white hover:bg-brand-900 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all">
              <Send size={13} /> Gerar Link de Aceite
            </button>
          )}
        </div>
      </div>

      {/* Link de aceite gerado */}
      {linkAceite && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-5 flex items-center gap-3">
          <CheckCircle size={18} className="text-green-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-green-700 mb-1">Link de aceite gerado (válido por 7 dias)</p>
            <p className="text-xs text-gray-600 truncate font-mono">{linkAceite}</p>
          </div>
          <button onClick={copiarLink}
            className="flex items-center gap-1.5 border border-green-300 text-green-700 hover:bg-green-100 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0">
            <Copy size={13} /> Copiar
          </button>
        </div>
      )}

      {/* Grid de informações */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Coluna principal */}
        <div className="lg:col-span-2 space-y-5">
          {/* Cliente */}
          <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
            <h3 className="font-bold text-brand-900 text-sm mb-3 flex items-center gap-2">
              <User size={15} className="text-brand-700" /> Dados do Cliente
            </h3>
            <div className="space-y-1.5 text-sm">
              <div className="flex gap-2">
                <span className="text-gray-400 w-32 shrink-0">Nome</span>
                <span className="font-medium text-gray-800">{proposta.cliente?.nome_display || "—"}</span>
              </div>
              <div className="flex gap-2">
                <span className="text-gray-400 w-32 shrink-0">Documento</span>
                <span className="text-gray-700">{proposta.cliente?.documento_display || "—"}</span>
              </div>
              {proposta.cliente?.email && (
                <div className="flex gap-2">
                  <span className="text-gray-400 w-32 shrink-0">E-mail</span>
                  <span className="text-gray-700">{proposta.cliente.email}</span>
                </div>
              )}
              {proposta.cliente?.whatsapp && (
                <div className="flex gap-2">
                  <span className="text-gray-400 w-32 shrink-0">WhatsApp</span>
                  <span className="text-gray-700">{proposta.cliente.whatsapp}</span>
                </div>
              )}
            </div>
          </div>

          {/* Serviços */}
          {proposta.servicos?.length > 0 && (
            <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
              <h3 className="font-bold text-brand-900 text-sm mb-3 flex items-center gap-2">
                <FileText size={15} className="text-brand-700" /> Serviços Propostos
              </h3>
              <div className="space-y-3">
                {proposta.servicos.map((s: any, i: number) => (
                  <div key={s.id} className="border-l-2 border-brand-300 pl-3">
                    <p className="font-semibold text-sm text-brand-900">
                      {i + 1}. {s.nome_servico}
                    </p>
                    {s.area_juridica && (
                      <span className="text-xs text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
                        {s.area_juridica}
                      </span>
                    )}
                    {s.descricao && (
                      <p className="text-xs text-gray-600 mt-1">{s.descricao}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Honorários */}
          {proposta.pagamentos?.length > 0 && (
            <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
              <h3 className="font-bold text-brand-900 text-sm mb-3">Condições de Honorários</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-brand-900 text-white">
                      <th className="px-3 py-2 text-left rounded-tl-lg">Nº</th>
                      <th className="px-3 py-2 text-left">Descrição</th>
                      <th className="px-3 py-2 text-right">Valor</th>
                      <th className="px-3 py-2 text-center">Vencimento</th>
                      <th className="px-3 py-2 text-center rounded-tr-lg">Pagamento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposta.pagamentos.map((pg: any, i: number) => (
                      <tr key={pg.id} className={i % 2 === 0 ? "bg-brand-50" : "bg-white"}>
                        <td className="px-3 py-2">{pg.numero_parcela}</td>
                        <td className="px-3 py-2">{pg.descricao || "—"}</td>
                        <td className="px-3 py-2 text-right font-semibold">{brl(pg.valor)}</td>
                        <td className="px-3 py-2 text-center">{fmt(pg.data_vencimento)}</td>
                        <td className="px-3 py-2 text-center capitalize">{pg.forma_pagamento || "—"}</td>
                      </tr>
                    ))}
                    <tr className="bg-brand-900 text-white font-bold">
                      <td colSpan={2} className="px-3 py-2 rounded-bl-lg">Total</td>
                      <td className="px-3 py-2 text-right">{brl(totalHonorarios)}</td>
                      <td colSpan={2} className="rounded-br-lg"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Honorário de êxito */}
          {proposta.honorario_exito?.tem_exito && (
            <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
              <h3 className="font-bold text-brand-900 text-sm mb-2">Honorários de Êxito</h3>
              <p className="text-sm font-semibold text-brand-700 mb-1">
                {proposta.honorario_exito.percentual}% sobre o resultado
              </p>
              {proposta.honorario_exito.texto_personalizado && (
                <p className="text-xs text-gray-600 italic">{proposta.honorario_exito.texto_personalizado}</p>
              )}
            </div>
          )}
        </div>

        {/* Coluna lateral */}
        <div className="space-y-5">
          {/* Responsáveis */}
          <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
            <h3 className="font-bold text-brand-900 text-sm mb-3">Responsáveis</h3>
            <div className="space-y-2">
              {proposta.responsaveis?.map((r: any) => (
                <div key={r.id} className="flex items-start gap-2">
                  <div className={clsx(
                    "w-2 h-2 rounded-full mt-1.5 shrink-0",
                    r.eh_principal ? "bg-brand-700" : "bg-brand-300"
                  )} />
                  <div>
                    <p className="text-xs font-semibold text-brand-900">{r.nome}</p>
                    <p className="text-[10px] text-gray-400">{r.oab}</p>
                    {r.eh_principal && (
                      <span className="text-[10px] text-brand-700 font-medium">Principal</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Datas e informações */}
          <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
            <h3 className="font-bold text-brand-900 text-sm mb-3">Informações</h3>
            <div className="space-y-2 text-xs">
              {[
                { label: "Área Jurídica",  valor: proposta.area_juridica },
                { label: "Tipo",           valor: proposta.tipo_proposta === "empresarial" ? "Proposta Empresarial" : "Serviço Específico" },
                { label: "Data da Reunião", valor: fmt(proposta.data_reuniao) },
                { label: "Válida até",     valor: fmt(proposta.data_validade) },
                { label: "Criada em",      valor: fmt(proposta.criado_em) },
                { label: "Atualizada em",  valor: fmt(proposta.atualizado_em) },
                proposta.enviado_em && { label: "Enviada em",  valor: fmt(proposta.enviado_em) },
                proposta.aceito_em  && { label: "Aceita em",   valor: fmt(proposta.aceito_em) },
              ].filter(Boolean).map((item: any) => (
                <div key={item.label} className="flex justify-between gap-2">
                  <span className="text-gray-400">{item.label}</span>
                  <span className="font-medium text-gray-800 text-right">{item.valor || "—"}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Link para cliente */}
          <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
            <Link href={`/clientes/${proposta.cliente?.id}`}
              className="flex items-center gap-2 text-brand-700 hover:text-brand-900 text-xs font-semibold transition-colors">
              <User size={14} /> Ver perfil do cliente →
            </Link>
          </div>
        </div>
      </div>
    </div>

    {/* Modal seleção de advogados para procuração */}
    {modalProc && (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-brand-900 text-base">Gerar Procuração</h3>
            <button onClick={() => setModalProc(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
              <XIcon size={16} className="text-gray-500" />
            </button>
          </div>
          <p className="text-xs text-gray-500 mb-4">Selecione os advogados que constarão na procuração:</p>
          <div className="space-y-2 mb-6">
            {[
              { id: "nelson",  label: "Dr. Nelson H. S. Brandão",    oab: "OAB/PR 93.834",  padrao: true  },
              { id: "joao",   label: "Dr. João A. da Cruz Junior",  oab: "OAB/PR 116.597", padrao: false },
              { id: "diego",  label: "Dr. Diego Carneiro Bastos",    oab: "OAB/PR 117.897", padrao: false },
              { id: "amanda", label: "Dra. Amanda R. dos Anjos",     oab: "OAB/PR 98.505",  padrao: false },
            ].map(adv => (
              <label key={adv.id} className="flex items-center gap-3 p-3 rounded-xl border border-brand-300/50 cursor-pointer hover:bg-brand-50 transition-colors">
                <input type="checkbox"
                  checked={(advSel as any)[adv.id]}
                  disabled={adv.padrao}
                  onChange={e => setAdvSel(p => ({ ...p, [adv.id]: e.target.checked }))}
                  className="rounded border-brand-300 text-brand-700 w-4 h-4" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-brand-900">{adv.label}</p>
                  <p className="text-[10px] text-gray-400">{adv.oab}{adv.padrao ? " (padrão)" : ""}</p>
                </div>
                {(advSel as any)[adv.id] && <CheckIcon size={14} className="text-brand-700 shrink-0" />}
              </label>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={() => setModalProc(false)}
              className="flex-1 border border-brand-300 text-brand-700 py-2.5 rounded-xl text-sm font-semibold hover:border-brand-700 transition-all">
              Cancelar
            </button>
            <button onClick={baixarProcuracao}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-all">
              Gerar PDF
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
