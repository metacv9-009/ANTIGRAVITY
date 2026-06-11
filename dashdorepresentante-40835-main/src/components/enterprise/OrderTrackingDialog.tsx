import { CheckCircle2, Circle, Clock3 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Pedido { id: string; created_at: string; status_transacao: string; programado_em: string | null; programado_por: string | null; notificado_faturamento_em: string | null; notificado_faturamento_por: string | null; coletado_em: string | null; coletado_por: string | null; entregue_em: string | null; entregue_por: string | null; cliente_nome?: string }

export const OrderTrackingDialog = ({ pedido, onClose }: { pedido: Pedido | null; onClose: () => void }) => {
  if (!pedido) return null;
  const steps = [
    { label: "Pedido criado", at: pedido.created_at, by: "Representante" },
    { label: "Programação logística", at: pedido.programado_em, by: pedido.programado_por },
    { label: "Faturamento solicitado", at: pedido.notificado_faturamento_em, by: pedido.notificado_faturamento_por },
    { label: "Coletado na fábrica", at: pedido.coletado_em, by: pedido.coletado_por },
    { label: "Entregue ao cliente", at: pedido.entregue_em, by: pedido.entregue_por },
  ];
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="max-w-xl"><DialogHeader><DialogTitle>Rastreamento #{pedido.id.slice(0, 8).toUpperCase()}</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">{pedido.cliente_nome} · Situação: {pedido.status_transacao.replace(/_/g, " ")}</p><div className="mt-3 space-y-0">{steps.map((step, index) => <div key={step.label} className="relative flex gap-3 pb-6 last:pb-0">{index < steps.length - 1 && <span className="absolute left-[11px] top-6 h-[calc(100%-12px)] w-px bg-border"/>}{step.at ? <CheckCircle2 className="relative z-10 h-6 w-6 shrink-0 text-success"/> : <Circle className="relative z-10 h-6 w-6 shrink-0 text-muted-foreground"/>}<div><p className="font-semibold">{step.label}</p>{step.at ? <><p className="text-sm">{new Date(step.at).toLocaleString("pt-BR")}</p><p className="text-xs text-muted-foreground">Responsável: {step.by || "Não registrado"}</p></> : <p className="flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3 w-3"/>Horário não registrado</p>}</div></div>)}</div></DialogContent></Dialog>;
};