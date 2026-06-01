import clsx from "clsx";

const STATUS_CONFIG: Record<string, { label: string; classes: string }> = {
  rascunho:             { label: "Rascunho",             classes: "bg-gray-100 text-gray-600" },
  em_revisao:           { label: "Em Revisão",           classes: "bg-amber-100 text-amber-700" },
  aprovada:             { label: "Aprovada",             classes: "bg-blue-100 text-blue-700" },
  enviada_cliente:      { label: "Enviada ao Cliente",   classes: "bg-indigo-100 text-indigo-700" },
  visualizada:          { label: "Visualizada",          classes: "bg-purple-100 text-purple-700" },
  aceita:               { label: "Aceita",               classes: "bg-green-100 text-green-700" },
  adequacao_solicitada: { label: "Adequação Solicitada", classes: "bg-orange-100 text-orange-700" },
  adequada_reenviada:   { label: "Adequada e Reenviada", classes: "bg-cyan-100 text-cyan-700" },
  recusada:             { label: "Recusada",             classes: "bg-red-100 text-red-700" },
  cancelada:            { label: "Cancelada",            classes: "bg-slate-100 text-slate-500" },
  arquivada:            { label: "Arquivada",            classes: "bg-slate-100 text-slate-400" },
};

export function getStatusLabel(status: string): string {
  return STATUS_CONFIG[status]?.label ?? status;
}

export default function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, classes: "bg-gray-100 text-gray-500" };
  return (
    <span className={clsx("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", cfg.classes)}>
      {cfg.label}
    </span>
  );
}
