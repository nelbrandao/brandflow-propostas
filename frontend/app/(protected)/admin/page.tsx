"use client";
import Link from "next/link";
import { Users, Key, BookOpen, Shield } from "lucide-react";

const cards = [
  {
    href: "/admin/usuarios",
    icon: Users,
    titulo: "UsuÃÂ¡rios do Sistema",
    desc: "Gerenciar contas, perfis de acesso e senhas dos usuÃÂ¡rios do BrandFlow Propostas.",
  },
  {
    href: "/admin/minha-conta",
    icon: Key,
    titulo: "Minha Conta",
    desc: "Alterar nome, e-mail e senha da sua conta.",
  },
  {
    href: "/catalogo",
    icon: BookOpen,
    titulo: "CatÃÂ¡logo de ServiÃÂ§os",
    desc: "Gerenciar os serviÃÂ§os jurÃÂ­dicos disponÃÂ­veis para seleÃÂ§ÃÂ£o nas propostas.",
  },
];

export default function AdminPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Shield size={22} className="text-brand-700" />
        <div>
          <h1 className="text-xl font-bold text-brand-900">ConfiguraÃÂ§ÃÂµes</h1>
          <p className="text-gray-500 text-xs mt-0.5">BrandFlow Propostas ââ¬â N.H. BrandÃÂ£o Advocacia</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(c => (
          <Link key={c.href} href={c.href}
            className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-6 hover:border-brand-700 hover:shadow-md transition-all group">
            <div className="w-10 h-10 bg-brand-50 group-hover:bg-brand-700 rounded-xl flex items-center justify-center mb-4 transition-all">
              <c.icon size={20} className="text-brand-700 group-hover:text-white transition-colors" />
            </div>
            <h3 className="font-bold text-brand-900 text-sm mb-1.5">{c.titulo}</h3>
            <p className="text-xs text-gray-500 leading-relaxed">{c.desc}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 bg-brand-900 rounded-xl p-5 text-center">
        <p className="text-brand-300 text-xs">
          BrandFlow Propostas v1.0 Ã· N.H. BrandÃÂ£o Advocacia Ã· Londrina ââ¬â PR
        </p>
        <p className="text-brand-700/60 text-[10px] mt-1">
          Sistema interno de elaboraÃÂ§ÃÂ£o e controle de propostas de honorÃÂ¡rios advocatÃÂ­cios.
        </p>
      </div>
    </div>
  );
}
