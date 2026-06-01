"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, FileText, BookOpen,
  LogOut, Settings, ChevronRight, UserCog, User,
} from "lucide-react";
import clsx from "clsx";
import { useState, useEffect } from "react";

const menu = [
  { href: "/dashboard",  label: "Dashboard",           icon: LayoutDashboard },
  { href: "/propostas",  label: "Propostas", icon: FileText },
  { href: "/clientes",   label: "Clientes",             icon: Users },
  { href: "/catalogo",   label: "Catálogo de Serviços", icon: BookOpen },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState<{ nome: string; perfil_label: string } | null>(null);

  useEffect(() => {
    const u = localStorage.getItem("nhb_user");
    if (u) setUsuario(JSON.parse(u));
  }, []);

  const sair = () => {
    localStorage.removeItem("nhb_token");
    localStorage.removeItem("nhb_user");
    router.push("/login");
  };

  return (
    <aside className="w-64 min-h-screen bg-brand-900 flex flex-col shadow-2xl sticky top-0 h-screen overflow-y-auto">
      {/* Logo e nome */}
      <div className="px-4 pt-6 pb-4 border-b border-brand-700/50 flex flex-col items-center text-center">
        <img
          src="/logo-nhb-transparent.png"
          alt="N.H. Brandão Advocacia"
          className="w-full max-w-[150px] object-contain mb-3"
          style={{ maxHeight: "80px" }}
          onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
        <p className="text-white text-xs font-bold uppercase tracking-widest">BrandFlow Propostas</p>
        <p className="text-brand-300 text-[10px] mt-0.5">N.H. Brandão Advocacia</p>
      </div>

      {/* Usuário logado */}
      {usuario && (
        <div className="px-4 py-2.5 border-b border-brand-700/40 bg-brand-700/20">
          <p className="text-white text-xs font-semibold truncate">{usuario.nome}</p>
          <p className="text-brand-300 text-[10px]">{usuario.perfil_label}</p>
        </div>
      )}

      {/* Menu principal */}
      <nav className="flex-1 p-3 space-y-0.5">
        {menu.map(({ href, label, icon: Icon }) => {
          const ativo = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                ativo
                  ? "bg-white text-brand-900 shadow-sm"
                  : "text-brand-300 hover:bg-brand-700 hover:text-white"
              )}
            >
              <Icon size={16} className={ativo ? "text-brand-700" : ""} />
              <span className="flex-1 text-[13px]">{label}</span>
              {ativo && <ChevronRight size={13} className="text-brand-700" />}
            </Link>
          );
        })}
      </nav>

      {/* Rodapé */}
      <div className="p-3 border-t border-brand-700/40 space-y-0.5">
        <Link href="/admin/usuarios"
          className={clsx("flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-all",
            pathname.startsWith("/admin/usuarios")
              ? "bg-white text-brand-900 shadow-sm font-medium"
              : "text-brand-300 hover:bg-brand-700 hover:text-white")}>
          <UserCog size={15} /> Usuários
        </Link>
        <Link href="/admin/minha-conta"
          className={clsx("flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-all",
            pathname.startsWith("/admin/minha-conta")
              ? "bg-white text-brand-900 shadow-sm font-medium"
              : "text-brand-300 hover:bg-brand-700 hover:text-white")}>
          <User size={15} /> Minha Conta
        </Link>
        <Link href="/admin"
          className={clsx("flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-all",
            pathname === "/admin"
              ? "bg-white text-brand-900 shadow-sm font-medium"
              : "text-brand-300 hover:bg-brand-700 hover:text-white")}>
          <Settings size={15} /> Configurações
        </Link>
        <button
          onClick={sair}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] text-brand-300 hover:bg-red-700 hover:text-white transition-all"
        >
          <LogOut size={15} /> Sair
        </button>
        <p className="text-center text-brand-300 text-[10px] pt-2 opacity-50">
          www.nhbadvocacia.com.br
        </p>
      </div>
    </aside>
  );
}
