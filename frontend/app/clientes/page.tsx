"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { listarClientes } from "@/lib/api";
import ProtectedLayout from "@/components/ui/ProtectedLayout";
import { Search, Plus, Users, Building2, User } from "lucide-react";
import toast from "react-hot-toast";

export default function ClientesPage() {
  const router = useRouter();
  const [clientes, setClientes] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [modalAberto, setModalAberto] = useState(false);

  const carregar = async () => {
    setCarregando(true);
    try {
      const params: Record<string, string> = {};
      if (busca) params.q = busca;
      if (tipo)  params.tipo = tipo;
      const r = await listarClientes(params);
      setClientes(r.data);
    } catch {
      toast.error("Erro ao carregar clientes");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => { carregar(); }, [tipo]);

  const pesquisar = (e: React.FormEvent) => { e.preventDefault(); carregar(); };

  return (
    <ProtectedLayout>
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-brand-900">Clientes</h1>
          <p className="text-gray-500 text-xs mt-0.5">Cadastro de clientes vinculados a propostas</p>
        </div>
        <button
          onClick={() => setModalAberto(true)}
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
        >
          <Plus size={16} /> Novo Cliente
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-sm border border-brand-300/30 p-4 mb-5 flex flex-wrap gap-3 items-center">
        <form onSubmit={pesquisar} className="flex gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={busca}
              onChange={e => setBusca(e.target.value)}
              placeholder="Buscar por nome, CPF ou CNPJ..."
              className="w-full pl-8 pr-3 py-2 text-sm border border-brand-300 rounded-lg focus:outline-none focus:border-brand-700"
            />
          </div>
          <button type="submit" className="px-3 py-2 bg-brand-700 text-white rounded-lg text-sm hover:bg-brand-900 transition-all">
            Buscar
          </button>
        </form>
        <div className="flex gap-2">
          {[
            { val: "",   label: "Todos" },
            { val: "pf", label: "Pessoa Física" },
            { val: "pj", label: "Pessoa Jurídica" },
          ].map(op => (
            <button key={op.val} onClick={() => setTipo(op.val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tipo === op.val ? "bg-brand-700 text-white" : "border border-brand-300 text-brand-700 hover:border-brand-700"
              }`}>
              {op.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-gray-400 ml-auto">{clientes.length} cliente(s)</span>
      </div>

      {/* Lista */}
      <div className="bg-white rounded-xl shadow-sm border border-brand-300/30 overflow-hidden">
        {carregando ? (
          <div className="p-12 text-center text-gray-400 text-sm">Carregando...</div>
        ) : clientes.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={40} className="mx-auto text-brand-300 mb-3" />
            <p className="text-gray-500 text-sm">Nenhum cliente encontrado.</p>
          </div>
        ) : (
          <>
            <div className="hidden md:grid grid-cols-12 gap-2 px-5 py-3 bg-brand-900 text-white text-xs font-semibold uppercase tracking-wide">
              <div className="col-span-1"></div>
              <div className="col-span-4">Nome / Razão Social</div>
              <div className="col-span-3">Documento</div>
              <div className="col-span-2">Contato</div>
              <div className="col-span-2">Localidade</div>
            </div>
            <div className="divide-y divide-brand-50">
              {clientes.map(c => (
                <div key={c.id}
                  onClick={() => router.push(`/clientes/${c.id}`)}
                  className="px-5 py-3.5 hover:bg-brand-50 cursor-pointer transition-colors grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <div className="col-span-1">
                    {c.tipo_pessoa === "pj"
                      ? <Building2 size={18} className="text-brand-700" />
                      : <User size={18} className="text-brand-300" />
                    }
                  </div>
                  <div className="col-span-4">
                    <p className="text-sm font-semibold text-brand-900">{c.nome_display}</p>
                    <p className="text-xs text-gray-400">{c.tipo_pessoa === "pj" ? "Pessoa Jurídica" : "Pessoa Física"}</p>
                  </div>
                  <div className="col-span-3 text-xs text-gray-600 font-mono">{c.documento_display}</div>
                  <div className="col-span-2 text-xs text-gray-600">{c.whatsapp || c.email || "—"}</div>
                  <div className="col-span-2 text-xs text-gray-600">
                    {[c.cidade, c.estado].filter(Boolean).join(", ") || "—"}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Modal de novo cliente — simplificado para abertura via wizard */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm text-center">
            <h3 className="font-bold text-brand-900 mb-3">Criar novo cliente</h3>
            <p className="text-sm text-gray-500 mb-5">
              Para criar um cliente, inicie uma nova proposta e cadastre o cliente diretamente no primeiro passo do assistente.
            </p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setModalAberto(false)}
                className="px-4 py-2 border border-brand-300 text-brand-700 rounded-lg text-sm font-semibold hover:border-brand-700">
                Fechar
              </button>
              <a href="/propostas/nova"
                className="px-4 py-2 bg-brand-700 text-white rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all">
                Nova Proposta
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
    </ProtectedLayout>
  );
}
