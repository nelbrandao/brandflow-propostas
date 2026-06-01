"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ProtectedLayout from "@/components/ui/ProtectedLayout";
import Link from "next/link";
import { buscarClientePorId, propostasDoCliente } from "@/lib/api";
import StatusBadge from "@/components/ui/StatusBadge";
import { ArrowLeft, User, Building2, FileText, Plus, Mail, Phone, MapPin, Calendar } from "lucide-react";
import toast from "react-hot-toast";

const fmt = (d: string | null) => d ? new Date(d).toLocaleDateString("pt-BR") : "—";

export default function ClienteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [cliente, setCliente] = useState<any>(null);
  const [propostas, setPropostas] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    Promise.all([buscarClientePorId(id), propostasDoCliente(id)])
      .then(([c, p]) => {
        setCliente(c.data);
        setPropostas(p.data);
      })
      .catch(() => { toast.error("Cliente não encontrado"); router.replace("/clientes"); })
      .finally(() => setCarregando(false));
  }, [id]);

  if (carregando) return <div className="p-10 text-center text-gray-400">Carregando...</div>;
  if (!cliente) return null;

  const isPJ = cliente.tipo_pessoa === "pj";

  return (
    <ProtectedLayout>
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="p-1.5 hover:bg-brand-300/30 rounded-lg transition-colors">
          <ArrowLeft size={18} className="text-brand-700" />
        </button>
        <div className="flex items-center gap-3 flex-1">
          {isPJ
            ? <Building2 size={22} className="text-brand-700" />
            : <User size={22} className="text-brand-300" />}
          <div>
            <h1 className="text-xl font-bold text-brand-900">{cliente.nome_display}</h1>
            <p className="text-xs text-gray-500">{cliente.documento_display} · {isPJ ? "Pessoa Jurídica" : "Pessoa Física"}</p>
          </div>
        </div>
        <Link href={`/propostas/nova?cliente_id=${id}`}
          className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm">
          <Plus size={16} /> Nova Proposta
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Dados do cliente */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
            <h3 className="font-bold text-brand-900 text-sm mb-4">Dados Cadastrais</h3>
            <div className="space-y-3">
              {[
                cliente.email      && { icon: Mail,     label: "E-mail",   val: cliente.email },
                cliente.whatsapp   && { icon: Phone,    label: "WhatsApp", val: cliente.whatsapp },
                (cliente.cidade || cliente.estado) && {
                  icon: MapPin, label: "Localidade",
                  val: [cliente.cidade, cliente.estado].filter(Boolean).join(", ")
                },
                cliente.endereco   && { icon: MapPin,   label: "Endereço", val: cliente.endereco },
              ].filter(Boolean).map((item: any) => (
                <div key={item.label} className="flex items-start gap-2.5">
                  <item.icon size={14} className="text-brand-300 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wide">{item.label}</p>
                    <p className="text-sm text-gray-800">{item.val}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PF extra */}
          {!isPJ && (
            <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
              <h3 className="font-bold text-brand-900 text-sm mb-3">Dados Pessoais</h3>
              <div className="space-y-2 text-xs">
                {[
                  { label: "CPF",          val: cliente.cpf },
                  { label: "RG",           val: cliente.rg },
                  { label: "Nascimento",   val: fmt(cliente.data_nascimento) },
                  { label: "Estado civil", val: cliente.estado_civil },
                  { label: "Nacionalidade",val: cliente.nacionalidade },
                  { label: "Profissão",    val: cliente.profissao },
                ].filter(i => i.val).map(i => (
                  <div key={i.label} className="flex justify-between">
                    <span className="text-gray-400">{i.label}</span>
                    <span className="font-medium text-gray-800">{i.val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PJ extra */}
          {isPJ && (
            <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm p-5">
              <h3 className="font-bold text-brand-900 text-sm mb-3">Dados Empresariais</h3>
              <div className="space-y-2 text-xs">
                {[
                  { label: "CNPJ",               val: cliente.cnpj },
                  { label: "Nome fantasia",       val: cliente.nome_fantasia },
                  { label: "Ramo de atividade",   val: cliente.ramo_atividade },
                  { label: "Representante legal", val: cliente.representante_legal },
                  { label: "CPF representante",   val: cliente.cpf_representante },
                  { label: "Cargo",               val: cliente.cargo_representante },
                  { label: "Insc. estadual",      val: cliente.inscricao_estadual },
                ].filter(i => i.val).map(i => (
                  <div key={i.label} className="flex justify-between gap-2">
                    <span className="text-gray-400 shrink-0">{i.label}</span>
                    <span className="font-medium text-gray-800 text-right">{i.val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Observações */}
          {cliente.observacoes_internas && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-amber-700 mb-1">Observações internas</p>
              <p className="text-xs text-amber-800">{cliente.observacoes_internas}</p>
            </div>
          )}

          <p className="text-[10px] text-gray-400 text-center">
            Cadastrado em {fmt(cliente.criado_em)}
          </p>
        </div>

        {/* Propostas */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-brand-300/30 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-brand-50 flex items-center justify-between">
              <h3 className="font-bold text-brand-900 text-sm flex items-center gap-2">
                <FileText size={15} className="text-brand-700" />
                Propostas Vinculadas
                <span className="bg-brand-50 text-brand-700 text-xs px-2 py-0.5 rounded-full font-normal">
                  {propostas.length}
                </span>
              </h3>
            </div>

            {propostas.length === 0 ? (
              <div className="p-10 text-center">
                <FileText size={36} className="mx-auto text-brand-300 mb-3" />
                <p className="text-gray-500 text-sm">Nenhuma proposta vinculada a este cliente.</p>
                <Link href={`/propostas/nova`}
                  className="mt-3 inline-flex items-center gap-2 bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-900 transition-all">
                  <Plus size={14} /> Criar Proposta
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-brand-50">
                {propostas.map(p => (
                  <div key={p.id}
                    onClick={() => router.push(`/propostas/${p.id}`)}
                    className="px-5 py-4 flex items-center gap-4 hover:bg-brand-50 cursor-pointer transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm text-brand-900">{p.numero}</span>
                        <span className="text-gray-400 text-xs">V{p.versao_atual}</span>
                      </div>
                      <p className="text-xs text-gray-400 flex items-center gap-1">
                        <Calendar size={11} /> {fmt(p.criado_em)}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </ProtectedLayout>
  );
}
