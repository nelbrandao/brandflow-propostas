"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/lib/api";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    try {
      const r = await login(email, senha);
      localStorage.setItem("nhb_token", r.data.access_token);
      localStorage.setItem("nhb_user", JSON.stringify(r.data.usuario));
      router.replace("/dashboard");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "E-mail ou senha incorretos.");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-900 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <img
            src="/logo-nhb-transparent.png"
            alt="N.H. Brandão Advocacia"
            className="h-16 mx-auto mb-4 object-contain"
            onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <h1 className="text-white text-xl font-bold tracking-wide">BrandFlow Propostas</h1>
          <p className="text-brand-300 text-sm mt-1">N.H. Brandão Advocacia</p>
        </div>

        {/* Formulário */}
        <div className="bg-white rounded-xl shadow-2xl p-8">
          <h2 className="text-brand-900 text-base font-bold mb-6 text-center">
            Acesso ao Sistema
          </h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-900 mb-1 uppercase tracking-wide">
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="seu@nhbadvocacia.com.br"
                className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-300 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-900 mb-1 uppercase tracking-wide">
                Senha
              </label>
              <input
                type="password"
                value={senha}
                onChange={e => setSenha(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-300 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={carregando}
              className="w-full bg-brand-700 hover:bg-brand-900 text-white font-semibold py-2.5 rounded-lg text-sm transition-all disabled:opacity-60 mt-2"
            >
              {carregando ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>

        <p className="text-center text-brand-300 text-xs mt-6 opacity-60">
          Acesso restrito — N.H. Brandão Advocacia
        </p>
      </div>
    </div>
  );
}
