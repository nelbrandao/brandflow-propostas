"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, FileText, BookOpen,
  LogOut, Settings, ChevronRight, UserCog, User,
  AlertTriangle,
} from "lucide-react";
import clsx from "clsx";
import { useState, useEffect } from "react";
import { dashboardResumo } from "@/lib/api";

const menu = [
  { href: "/dashboard",  label: "Dashboard",           icon: LayoutDashboard },
  { href: "/propostas",  label: "Propostas",            icon: FileText },
  { href: "/clientes",   label: "Clientes",             icon: Users },
  { href: "/catalogo",   label: "Catálogo de Serviços", icon: BookOpen },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router   = useRouter();
  const [usuario, setUsuario] = useState<{ nome: string; perfil_label: string } | null>(null);
  const [alertas, setAlertas] = useState(0);

  useEffect(() => {
    const u = localStorage.getItem("nhb_user");
    if (u) setUsuario(JSON.parse(u));

    // Badge de alertas: propostas vencendo + expiradas
    dashboardResumo()
      .then(r => {
        const d = r.data;
        setAlertas((d.vencendo_em_3_dias || 0) + (d.expiradas || 0));
      })
      .catch(() => {});
  }, []);

  const sair = () => {
    localStorage.removeItem("nhb_token");
    localStorage.removeItem("nhb_user");
    router.push("/login");
  };

  return (
    <aside className="w-64 min-h-screen bg-brand-900 flex flex-col shadow-2xl sticky top-0 h-screen overflow-y-auto">

      {/* Logo */}
      <div className="px-5 pt-6 pb-4 border-b border-white/8 flex flex-col items-center text-center">
        <img src="/logo-nhb-transparent.png" alt="N.H. Brandão Advocacia"
          className="w-full max-w-[140px] object-contain mb-3 drop-shadow"
          style={{ maxHeight: "76px" }}
          onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
        <p className="text-white text-[11px] font-bold uppercase tracking-[0.2em]">BrandFlow Propostas</p>
        <p className="text-brand-300 text-[10px] mt-0.5 opacity-70">N.H. Brandão Advocacia</p>
      </div>

      {/* Usuário */}
      {usuario && (
        <div className="px-4 py-3 border-b border-white/5 bg-white/4">
          <p className="text-white text-xs font-semibold truncate">{usuario.nome}</p>
          <p className="text-brand-300 text-[10px] opacity-70">{usuario.perfil_label}</p>
        </div>
      )}

      {/* Menu */}
      <nav className="flex-1 p-3 space-y-0.5 mt-1">
        {menu.map(({ href, label, icon: Icon }) => {
          const ativo = pathname === href || pathname.startsWith(href + "/");
          const temAlerta = href === "/propostas" && alertas > 0;
          return (
            <Link key={href} href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150",
                ativo
                  ? "bg-white text-brand-900 shadow-sm"
                  : "text-brand-300 hover:bg-white/8 hover:text-white"
              )}>
              <Icon size={16} className={ativo ? "text-brand-700" : "opacity-70"} />
              <span className="flex-1">{label}</span>
              {temAlerta && (
                <span className="bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                  {alertas > 9 ? "9+" : alertas}
                </span>
              )}
              {ativo && !temAlerta && <ChevronRight size={12} className="text-brand-700/60" />}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/8 space-y-0.5">
        {[
          { href: "/admin/usuarios",    label: "Usuários",    icon: UserCog },
          { href: "/admin/minha-conta", label: "Minha Conta", icon: User },
          { href: "/admin",             label: "Configurações", icon: Settings },
        ].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href}
            className={clsx(
              "flex items-center gap-3 px-3 py-2 rounded-xl text-[12px] transition-all",
              pathname.startsWith(href) && pathname !== "/admin" || pathname === href
                ? "bg-white/10 text-white font-medium"
                : "text-brand-300 opacity-60 hover:opacity-100 hover:bg-white/5 hover:text-white"
            )}>
            <Icon size={14} /> {label}
          </Link>
        ))}
        <button onClick={sair}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[12px] text-brand-300 opacity-60 hover:opacity-100 hover:bg-red-500/20 hover:text-red-400 transition-all mt-1">
          <LogOut size={14} /> Sair
        </button>
        <p className="text-center text-[10px] text-brand-300 opacity-30 pt-2">
          nhbadvocacia.com.br
        </p>
      </div>
    </aside>
  );
}
