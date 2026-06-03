"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { login } from "@/lib/api";
import toast from "react-hot-toast";
import api from "@/lib/api";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [ssoCarregando, setSsoCarregando] = useState(false);

  // SSO — entra direto se vier ?sso=TOKEN do portal
  useEffect(() => {
    const ssoToken = searchParams.get("sso");
    if (!ssoToken) return;
    setSsoCarregando(true);
    api.get("/api/auth/me", { headers: { Authorization: `Bearer ${ssoToken}` } })
      .then(r => {
        localStorage.setItem("nhb_token", ssoToken);
        localStorage.setItem("nhb_user", JSON.stringify(r.data));
        router.replace("/dashboard");
      })
      .catch(() => setSsoCarregando(false));
  }, [searchParams, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    try {
      const r = await login(email, senha);
      localStorage.setItem("nhb_token", r.data.access_token);
      const me = await api.get("/api/auth/me");
      localStorage.setItem("nhb_user", JSON.stringify(me.data));
      router.replace("/dashboard");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "E-mail ou senha incorretos.");
    } finally {
      setCarregando(false);
    }
  };

  if (ssoCarregando) {
    return (
      <div className="min-h-screen bg-brand-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-white mx-auto mb-4" />
          <p className="text-white text-lg font-medium">Entrando pelo portal...</p>
          <p className="text-brand-300 text-sm mt-1">Aguarde um instante</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-900 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/logo-nhb-transparent.png" alt="N.H. Brandão Advocacia"
            className="h-16 mx-auto mb-4 object-contain"
            onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <h1 className="text-white text-xl font-bold tracking-wide">BrandFlow Propostas</h1>
          <p className="text-brand-300 text-sm mt-1">N.H. Brandão Advocacia</p>
        </div>

        <div className="bg-white rounded-xl shadow-2xl p-8">
          <h2 className="text-brand-900 text-base font-bold mb-6 text-center">Acesso ao Sistema</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-900 mb-1 uppercase tracking-wide">E-mail</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                required placeholder="seu@nhbadvocacia.com.br"
                className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-300 transition-all" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-900 mb-1 uppercase tracking-wide">Senha</label>
              <input type="password" value={senha} onChange={e => setSenha(e.target.value)}
                required placeholder="••••••••"
                className="w-full border border-brand-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-300 transition-all" />
            </div>
            <button type="submit" disabled={carregando}
              className="w-full bg-brand-700 hover:bg-brand-900 text-white font-semibold py-2.5 rounded-lg text-sm transition-all disabled:opacity-60 mt-2">
              {carregando ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
        <p className="text-center text-brand-300 text-xs mt-6 opacity-60">Acesso restrito — N.H. Brandão Advocacia</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense><LoginInner /></Suspense>;
}
