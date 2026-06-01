"use client";
import { useEffect, useState } from "react";
import { me } from "@/lib/api";
import ProtectedLayout from "@/components/ui/ProtectedLayout";
import api from "@/lib/api";
import { User, Key, Check } from "lucide-react";
import toast from "react-hot-toast";

export default function MinhaContaPage() {
  const [usuario, setUsuario] = useState<any>(null);
  const [senha, setSenha] = useState({ atual: "", nova: "", confirmar: "" });
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    me().then(r => setUsuario(r.data)).catch(() => {});
    const u = localStorage.getItem("nhb_user");
    if (u) setUsuario(JSON.parse(u));
  }, []);

  const trocarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (senha.nova !== senha.confirmar) { toast.error("As senhas não conferem."); return; }
    if (senha.nova.length < 6) { toast.error("A nova senha deve ter pelo menos 6 caracteres."); return; }
    setSalvando(true);
    try {
      await api.patch(`/api/usuarios/${usuario?.id}/senha`, null, {
        params: { nova_senha: senha.nova }
      });
      toast.success("Senha alterada com sucesso!");
      setSenha({ atual: "", nova: "", confirmar: "" });
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Erro ao alterar senha.");
    } finally { setSalvando(false); }
  };

  return (
    <ProtectedLayout>
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-brand-900 mb-6">Minha Conta</h1>

      {/* Informações do usuário */}
      <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-6 mb-5">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 bg-brand-900 rounded-full flex items-center justify-center">
            <User size={26} className="text-white" />
          </div>
          <div>
            <h2 className="font-bold text-brand-900 text-base">{usuario?.nome}</h2>
            <p className="text-sm text-gray-500">{usuario?.email}</p>
            <span className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full font-medium mt-1 inline-block">
              {usuario?.perfil_label}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs text-gray-500">
          <div className="bg-brand-50 rounded-lg p-3">
            <p className="font-semibold text-brand-900 text-sm mb-0.5">Perfil de Acesso</p>
            <p>{usuario?.perfil_label}</p>
          </div>
          <div className="bg-brand-50 rounded-lg p-3">
            <p className="font-semibold text-brand-900 text-sm mb-0.5">Último Acesso</p>
            <p>{usuario?.ultimo_acesso
              ? new Date(usuario.ultimo_acesso).toLocaleString("pt-BR")
              : "—"}</p>
          </div>
        </div>
      </div>

      {/* Alterar senha */}
      <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Key size={18} className="text-brand-700" />
          <h3 className="font-bold text-brand-900">Alterar Senha</h3>
        </div>
        <form onSubmit={trocarSenha} className="space-y-3">
          {[
            { key: "nova",      label: "Nova senha",         placeholder: "Mínimo 6 caracteres" },
            { key: "confirmar", label: "Confirmar nova senha", placeholder: "Repita a nova senha" },
          ].map(f => (
            <div key={f.key}>
              <label className="block text-xs font-semibold text-brand-900 mb-1">{f.label}</label>
              <input type="password"
                value={(senha as any)[f.key]}
                onChange={e => setSenha(p => ({ ...p, [f.key]: e.target.value }))}
                placeholder={f.placeholder}
                className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          ))}
          <button type="submit" disabled={salvando || !senha.nova || !senha.confirmar}
            className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-60 mt-2">
            <Check size={15} /> {salvando ? "Salvando..." : "Alterar Senha"}
          </button>
        </form>
      </div>
    </div>
    </ProtectedLayout>
  );
}
