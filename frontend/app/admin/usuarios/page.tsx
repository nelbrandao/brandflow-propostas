"use client";
import { useEffect, useState } from "react";
import { listarUsuarios, criarUsuario, atualizarUsuario } from "@/lib/api";
import ProtectedLayout from "@/components/ui/ProtectedLayout";
import { Plus, Edit2, X, Check } from "lucide-react";
import toast from "react-hot-toast";
import clsx from "clsx";

const PERFIS = [
  { val: "admin",       label: "Administrador" },
  { val: "adv_senior",  label: "Adv. Sênior" },
  { val: "advogado",    label: "Advogado" },
  { val: "atendimento", label: "Atendimento" },
  { val: "financeiro",  label: "Financeiro" },
  { val: "leitura",     label: "Leitura" },
];

const EMPTY_FORM = { nome: "", email: "", senha: "", perfil: "advogado", ativo: true };

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modal, setModal] = useState<false | "novo" | string>(false);
  const [form, setForm] = useState<any>(EMPTY_FORM);
  const [salvando, setSalvando] = useState(false);

  const carregar = () => {
    listarUsuarios()
      .then(r => setUsuarios(r.data))
      .catch(() => toast.error("Erro ao carregar usuários"))
      .finally(() => setCarregando(false));
  };

  useEffect(() => { carregar(); }, []);

  const abrirNovo = () => { setForm(EMPTY_FORM); setModal("novo"); };
  const abrirEditar = (u: any) => {
    setForm({ nome: u.nome, email: u.email, senha: "", perfil: u.perfil, ativo: u.ativo });
    setModal(u.id);
  };

  const salvar = async () => {
    if (!form.nome || !form.email) { toast.error("Nome e e-mail são obrigatórios."); return; }
    setSalvando(true);
    try {
      if (modal === "novo") {
        if (!form.senha) { toast.error("Senha obrigatória para novo usuário."); setSalvando(false); return; }
        await criarUsuario(form);
        toast.success("Usuário criado.");
      } else {
        await atualizarUsuario(modal as string, form);
        toast.success("Usuário atualizado.");
      }
      setModal(false);
      carregar();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro ao salvar.");
    } finally { setSalvando(false); }
  };

  return (
    <ProtectedLayout>
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-brand-900">Usuários do Sistema</h1>
          <p className="text-gray-500 text-xs mt-0.5">BrandFlow Propostas — Controle de acessos</p>
        </div>
        <button onClick={abrirNovo}
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm">
          <Plus size={16} /> Novo Usuário
        </button>
      </div>

      <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm overflow-hidden">
        {carregando ? (
          <div className="p-10 text-center text-gray-400 text-sm">Carregando...</div>
        ) : (
          <>
            <div className="grid grid-cols-12 gap-2 px-5 py-3 bg-brand-900 text-white text-xs font-semibold uppercase tracking-wide">
              <div className="col-span-4">Nome</div>
              <div className="col-span-4">E-mail</div>
              <div className="col-span-2">Perfil</div>
              <div className="col-span-1 text-center">Ativo</div>
              <div className="col-span-1 text-center">Ações</div>
            </div>
            <div className="divide-y divide-brand-50">
              {usuarios.map(u => (
                <div key={u.id} className="grid grid-cols-12 gap-2 px-5 py-3.5 items-center hover:bg-brand-50 transition-colors">
                  <div className="col-span-4 font-medium text-sm text-brand-900 truncate">{u.nome}</div>
                  <div className="col-span-4 text-xs text-gray-600 truncate">{u.email}</div>
                  <div className="col-span-2">
                    <span className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full font-medium">
                      {u.perfil_label}
                    </span>
                  </div>
                  <div className="col-span-1 flex justify-center">
                    {u.ativo
                      ? <Check size={15} className="text-green-500" />
                      : <X size={15} className="text-red-400" />}
                  </div>
                  <div className="col-span-1 flex justify-center">
                    <button onClick={() => abrirEditar(u)}
                      className="p-1.5 hover:bg-brand-300/30 rounded-lg transition-colors">
                      <Edit2 size={14} className="text-brand-700" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      {modal !== false && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-brand-900 text-base">
                {modal === "novo" ? "Novo Usuário" : "Editar Usuário"}
              </h3>
              <button onClick={() => setModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <div className="space-y-3">
              {[
                { key: "nome",  label: "Nome completo *", type: "text" },
                { key: "email", label: "E-mail *",         type: "email" },
                { key: "senha", label: modal === "novo" ? "Senha *" : "Nova senha (deixe em branco para manter)", type: "password" },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-brand-900 mb-1">{f.label}</label>
                  <input type={f.type} value={form[f.key] || ""}
                    onChange={e => setForm((p: any) => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-brand-900 mb-1">Perfil de acesso</label>
                <select value={form.perfil} onChange={e => setForm((p: any) => ({ ...p, perfil: e.target.value }))}
                  className="w-full border border-brand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-700">
                  {PERFIS.map(p => <option key={p.val} value={p.val}>{p.label}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.ativo}
                  onChange={e => setForm((p: any) => ({ ...p, ativo: e.target.checked }))}
                  className="rounded border-brand-300 text-brand-700" />
                <span className="text-sm text-gray-700">Usuário ativo</span>
              </label>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setModal(false)}
                className="flex-1 border border-brand-300 text-brand-700 py-2.5 rounded-lg text-sm font-semibold hover:border-brand-700 transition-all">
                Cancelar
              </button>
              <button onClick={salvar} disabled={salvando}
                className="flex-1 bg-brand-700 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all disabled:opacity-60">
                {salvando ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </ProtectedLayout>
  );
}
