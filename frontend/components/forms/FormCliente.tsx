"use client";
import { useState } from "react";
import { Check, X, Search, User, Building2, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { buscarClientes, criarCliente } from "@/lib/api";
import {
  mascaraCPF, mascaraCNPJ, mascaraCelular, mascaraCEP,
  validarCPF, validarCNPJ, buscarCEP,
} from "@/lib/mascaras";

const ESTADOS = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG",
  "PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

interface Props {
  clienteExistente: any;
  setClienteExistente: (c: any) => void;
}

type Modo = "buscar" | "novo-pf" | "novo-pj";

const inp = "w-full border border-brand-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700 transition-colors";
const lbl = "block text-xs font-semibold text-brand-900 mb-1.5 uppercase tracking-wide";

export default function FormCliente({ clienteExistente, setClienteExistente }: Props) {
  const [modo, setModo] = useState<Modo>("buscar");
  const [busca, setBusca] = useState("");
  const [resultados, setResultados] = useState<any[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState<Record<string, any>>({});

  const pesquisar = async () => {
    if (busca.length < 2) return;
    setBuscando(true);
    try {
      const r = await buscarClientes(busca);
      setResultados(r.data);
    } finally { setBuscando(false); }
  };

  const set = (campo: string, valor: string) => {
    setForm(p => ({ ...p, [campo]: valor }));
  };

  const handleMascara = async (campo: string, valor: string) => {
    let v = valor;
    if (campo === "cpf" || campo === "cpf_representante") v = mascaraCPF(v);
    else if (campo === "cnpj") v = mascaraCNPJ(v);
    else if (campo === "whatsapp") v = mascaraCelular(v);
    else if (campo === "cep") {
      v = mascaraCEP(v);
      if (v.replace(/\D/g, "").length === 8) {
        const end = await buscarCEP(v);
        if (end) {
          setForm(p => ({
            ...p, cep: v,
            endereco: end.logradouro,
            cidade: end.localidade,
            estado: end.uf,
          }));
          return;
        }
      }
    }
    set(campo, v);
  };

  const cadastrar = async () => {
    if (modo === "novo-pf" && !form.nome_completo) {
      toast.error("Nome completo obrigatorio."); return;
    }
    if (modo === "novo-pf" && form.cpf && form.cpf.length === 14 && !validarCPF(form.cpf)) {
      toast.error("CPF invalido."); return;
    }
    if (modo === "novo-pj" && !form.razao_social) {
      toast.error("Razao social obrigatoria."); return;
    }
    if (modo === "novo-pj" && form.cnpj && form.cnpj.length === 18 && !validarCNPJ(form.cnpj)) {
      toast.error("CNPJ invalido."); return;
    }
    setSalvando(true);
    try {
      const r = await criarCliente({ ...form, tipo_pessoa: modo === "novo-pj" ? "pj" : "pf" });
      setClienteExistente(r.data);
      setModo("buscar");
      toast.success("Cliente cadastrado!");
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro ao cadastrar cliente.");
    } finally { setSalvando(false); }
  };

  // ── CLIENTE SELECIONADO ────────────────────────────────────────────────────
  if (clienteExistente) {
    return (
      <div className="bg-brand-50 border-2 border-brand-700 rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {clienteExistente.tipo_pessoa === "pj"
            ? <Building2 size={18} className="text-brand-700 shrink-0" />
            : <User size={18} className="text-brand-300 shrink-0" />}
          <div>
            <p className="font-bold text-sm text-brand-900">{clienteExistente.nome_display}</p>
            <p className="text-xs text-gray-400">{clienteExistente.documento_display}</p>
          </div>
        </div>
        <button onClick={() => setClienteExistente(null)}
          className="p-1.5 hover:bg-red-50 rounded-lg transition-colors">
          <X size={16} className="text-red-500" />
        </button>
      </div>
    );
  }

  // ── BUSCA ──────────────────────────────────────────────────────────────────
  if (modo === "buscar") {
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={busca} onChange={e => setBusca(e.target.value)}
              onKeyDown={e => e.key === "Enter" && pesquisar()}
              placeholder="Buscar por nome, CPF ou CNPJ..."
              className="w-full pl-8 pr-3 py-2.5 text-sm border border-brand-300 rounded-xl focus:outline-none focus:border-brand-700" />
          </div>
          <button onClick={pesquisar} disabled={buscando}
            className="px-4 py-2.5 bg-brand-700 text-white rounded-xl text-sm font-semibold hover:bg-brand-900 transition-all disabled:opacity-60">
            {buscando ? "..." : "Buscar"}
          </button>
        </div>

        {resultados.length > 0 && (
          <div className="border border-brand-300 rounded-xl overflow-hidden">
            {resultados.map(c => (
              <div key={c.id} onClick={() => { setClienteExistente(c); setResultados([]); }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-brand-50 cursor-pointer border-b last:border-0 transition-colors">
                {c.tipo_pessoa === "pj"
                  ? <Building2 size={15} className="text-brand-700 shrink-0" />
                  : <User size={15} className="text-brand-300 shrink-0" />}
                <div>
                  <p className="text-sm font-semibold text-brand-900">{c.nome_display}</p>
                  <p className="text-xs text-gray-400">{c.documento_display}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {resultados.length === 0 && busca.length > 0 && !buscando && (
          <p className="text-xs text-gray-400 text-center py-2">Nenhum cliente encontrado.</p>
        )}

        <div className="flex gap-3 pt-1">
          <button onClick={() => { setModo("novo-pf"); setForm({}); }}
            className="flex items-center gap-2 border-2 border-brand-300 hover:border-brand-700 text-brand-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all">
            <Plus size={14} /> Nova Pessoa Fisica
          </button>
          <button onClick={() => { setModo("novo-pj"); setForm({}); }}
            className="flex items-center gap-2 border-2 border-brand-300 hover:border-brand-700 text-brand-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all">
            <Plus size={14} /> Nova Pessoa Juridica
          </button>
        </div>
      </div>
    );
  }

  // ── FORMULARIO PF ──────────────────────────────────────────────────────────
  if (modo === "novo-pf") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => setModo("buscar")} className="text-xs text-brand-700 hover:underline">
            &larr; Voltar
          </button>
          <h3 className="font-semibold text-brand-900 text-sm">Cadastrar Pessoa Fisica</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

          <div className="md:col-span-2">
            <label className={lbl}>Nome completo *</label>
            <input type="text" value={form.nome_completo || ""} placeholder="Nome conforme documento"
              onChange={e => set("nome_completo", e.target.value)} className={inp} />
          </div>

          <div>
            <label className={lbl}>CPF *</label>
            <input type="text" value={form.cpf || ""} placeholder="000.000.000-00" maxLength={14}
              onChange={e => handleMascara("cpf", e.target.value)} className={inp} />
            {form.cpf?.length === 14 && !validarCPF(form.cpf) && (
              <p className="text-red-500 text-[10px] mt-1">CPF invalido</p>
            )}
            {form.cpf?.length === 14 && validarCPF(form.cpf) && (
              <p className="text-green-600 text-[10px] mt-1 flex items-center gap-1">
                <Check size={10} /> CPF valido
              </p>
            )}
          </div>

          <div>
            <label className={lbl}>RG</label>
            <input type="text" value={form.rg || ""} onChange={e => set("rg", e.target.value)} className={inp} />
          </div>

          <div>
            <label className={lbl}>E-mail</label>
            <input type="email" value={form.email || ""} placeholder="email@exemplo.com"
              onChange={e => set("email", e.target.value)} className={inp} />
          </div>

          <div>
            <label className={lbl}>WhatsApp</label>
            <input type="text" value={form.whatsapp || ""} placeholder="(00) 00000-0000" maxLength={15}
              onChange={e => handleMascara("whatsapp", e.target.value)} className={inp} />
          </div>

          <div>
            <label className={lbl}>Profissao</label>
            <input type="text" value={form.profissao || ""}
              onChange={e => set("profissao", e.target.value)} className={inp} />
          </div>

          <div>
            <label className={lbl}>Estado civil</label>
            <select value={form.estado_civil || ""} onChange={e => set("estado_civil", e.target.value)} className={inp}>
              <option value=""></option>
              {["Solteiro(a)","Casado(a)","Divorciado(a)","Viuvo(a)","Uniao estavel"].map(v =>
                <option key={v} value={v}>{v}</option>
              )}
            </select>
          </div>

          <div>
            <label className={lbl}>CEP</label>
            <input type="text" value={form.cep || ""} placeholder="00000-000" maxLength={9}
              onChange={e => handleMascara("cep", e.target.value)} className={inp} />
          </div>

          <div className="md:col-span-2">
            <label className={lbl}>Endereco</label>
            <input type="text" value={form.endereco || ""} placeholder="Preenchido automaticamente pelo CEP"
              onChange={e => set("endereco", e.target.value)} className={inp} />
          </div>

          <div>
            <label className={lbl}>Cidade</label>
            <input type="text" value={form.cidade || ""} onChange={e => set("cidade", e.target.value)} className={inp} />
          </div>

          <div>
            <label className={lbl}>Estado</label>
            <select value={form.estado || ""} onChange={e => set("estado", e.target.value)} className={inp}>
              <option value=""></option>
              {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className={lbl}>Observacoes internas</label>
            <textarea rows={2} value={form.observacoes_internas || ""}
              onChange={e => set("observacoes_internas", e.target.value)}
              className={`${inp} resize-none`} />
          </div>
        </div>

        <button onClick={cadastrar} disabled={salvando}
          className="bg-brand-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-900 transition-all disabled:opacity-60">
          {salvando ? "Salvando..." : "Cadastrar Cliente"}
        </button>
      </div>
    );
  }

  // ── FORMULARIO PJ ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setModo("buscar")} className="text-xs text-brand-700 hover:underline">
          &larr; Voltar
        </button>
        <h3 className="font-semibold text-brand-900 text-sm">Cadastrar Pessoa Juridica</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

        <div className="md:col-span-2">
          <label className={lbl}>Razao social *</label>
          <input type="text" value={form.razao_social || ""}
            onChange={e => set("razao_social", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>CNPJ *</label>
          <input type="text" value={form.cnpj || ""} placeholder="00.000.000/0000-00" maxLength={18}
            onChange={e => handleMascara("cnpj", e.target.value)} className={inp} />
          {form.cnpj?.length === 18 && !validarCNPJ(form.cnpj) && (
            <p className="text-red-500 text-[10px] mt-1">CNPJ invalido</p>
          )}
          {form.cnpj?.length === 18 && validarCNPJ(form.cnpj) && (
            <p className="text-green-600 text-[10px] mt-1 flex items-center gap-1">
              <Check size={10} /> CNPJ valido
            </p>
          )}
        </div>

        <div>
          <label className={lbl}>Nome fantasia</label>
          <input type="text" value={form.nome_fantasia || ""}
            onChange={e => set("nome_fantasia", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>E-mail</label>
          <input type="email" value={form.email || ""} placeholder="email@empresa.com"
            onChange={e => set("email", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>WhatsApp</label>
          <input type="text" value={form.whatsapp || ""} placeholder="(00) 00000-0000" maxLength={15}
            onChange={e => handleMascara("whatsapp", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>Representante legal *</label>
          <input type="text" value={form.representante_legal || ""}
            onChange={e => set("representante_legal", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>CPF do representante</label>
          <input type="text" value={form.cpf_representante || ""} placeholder="000.000.000-00" maxLength={14}
            onChange={e => handleMascara("cpf_representante", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>Cargo</label>
          <input type="text" value={form.cargo_representante || ""}
            onChange={e => set("cargo_representante", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>Ramo de atividade</label>
          <input type="text" value={form.ramo_atividade || ""}
            onChange={e => set("ramo_atividade", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>CEP</label>
          <input type="text" value={form.cep || ""} placeholder="00000-000" maxLength={9}
            onChange={e => handleMascara("cep", e.target.value)} className={inp} />
        </div>

        <div className="md:col-span-2">
          <label className={lbl}>Endereco</label>
          <input type="text" value={form.endereco || ""} placeholder="Preenchido automaticamente pelo CEP"
            onChange={e => set("endereco", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>Cidade</label>
          <input type="text" value={form.cidade || ""} onChange={e => set("cidade", e.target.value)} className={inp} />
        </div>

        <div>
          <label className={lbl}>Estado</label>
          <select value={form.estado || ""} onChange={e => set("estado", e.target.value)} className={inp}>
            <option value=""></option>
            {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className={lbl}>Observacoes internas</label>
          <textarea rows={2} value={form.observacoes_internas || ""}
            onChange={e => set("observacoes_internas", e.target.value)}
            className={`${inp} resize-none`} />
        </div>
      </div>

      <button onClick={cadastrar} disabled={salvando}
        className="bg-brand-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-900 transition-all disabled:opacity-60">
        {salvando ? "Salvando..." : "Cadastrar Cliente"}
      </button>
    </div>
  );
}
