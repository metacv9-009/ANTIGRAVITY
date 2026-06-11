import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FileText, Loader2, FileDown, Package, Upload, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { gerarPedidoPDF } from "@/utils/gerarPedidoPDF";
import { dispatchWebhook } from "@/utils/dispatchWebhook";
import { cn } from "@/lib/utils";

interface Pedido {
  id: string;
  vendedor_nome: string;
  cliente_id: string;
  total: number;
  cubagem_total: number;
  cliente_nome?: string;
  notificado_faturamento_em?: string | null;
}

interface Item {
  id: string;
  quantidade: number;
  cubagem_item: number;
  preco_unitario: number;
  subtotal: number;
  nome_tabela: string | null;
  produtos_nuvem: { codigo: string; descricao: string; unidade: string | null } | null;
}

interface PedidoFull {
  tipo_faturamento: string | null;
  condicao_pagamento: string | null;
  observacoes: string | null;
}

interface Cliente {
  razao_social: string;
  nome_fantasia: string | null;
  cnpj: string | null;
  endereco: string | null;
}

interface Props {
  pedido: Pedido | null;
  onClose: () => void;
}

const fmtMoney = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

const PedidoFaturamentoDialog = ({ pedido, onClose }: Props) => {
  const [itens, setItens] = useState<Item[]>([]);
  const [extra, setExtra] = useState<PedidoFull | null>(null);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [loading, setLoading] = useState(false);
  const [arquivoNF, setArquivoNF] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!pedido) {
      setItens([]); setExtra(null); setCliente(null); setArquivoNF(null);
      return;
    }
    const carregar = async () => {
      setLoading(true);
      const [itensRes, pedRes, cliRes] = await Promise.all([
        supabase
          .from("itens_pedido_nuvem")
          .select("id, quantidade, cubagem_item, preco_unitario, subtotal, nome_tabela, produtos_nuvem(codigo, descricao, unidade)")
          .eq("pedido_id", pedido.id),
        supabase
          .from("pedidos_nuvem")
          .select("tipo_faturamento, condicao_pagamento, observacoes")
          .eq("id", pedido.id)
          .maybeSingle(),
        supabase
          .from("clientes_nuvem")
          .select("razao_social, nome_fantasia, cnpj, endereco")
          .eq("id", pedido.cliente_id)
          .maybeSingle(),
      ]);
      setItens((itensRes.data ?? []) as any);
      setExtra((pedRes.data as any) ?? null);
      setCliente((cliRes.data as any) ?? null);
      setLoading(false);
    };
    carregar();
  }, [pedido]);

  const handleGerarPDF = () => {
    if (!pedido) return;
    gerarPedidoPDF(
      {
        numero: pedido.id.slice(0, 8).toUpperCase(),
        data_emissao: new Date(),
        cliente: {
          razao_social: cliente?.razao_social ?? pedido.cliente_nome ?? "—",
          nome_fantasia: cliente?.nome_fantasia ?? undefined,
          cnpj: cliente?.cnpj ?? undefined,
          endereco: cliente?.endereco ?? undefined,
        },
        vendedor_nome: pedido.vendedor_nome,
        itens: itens.map((it) => ({
          codigo: it.produtos_nuvem?.codigo ?? "—",
          descricao: it.produtos_nuvem?.descricao ?? "—",
          unidade: it.produtos_nuvem?.unidade ?? "UN",
          quantidade: Number(it.quantidade ?? 0),
          preco_unitario: Number(it.preco_unitario ?? 0),
          subtotal: Number(it.subtotal ?? 0),
          cubagem_item: Number(it.cubagem_item ?? 0),
        })),
        total: Number(pedido.total ?? 0),
        cubagem_total: Number(pedido.cubagem_total ?? 0),
      },
      { modo: "completo" },
    );
  };

  const handleConcluirFaturamento = async () => {
    if (!pedido || !arquivoNF) return;
    setEnviando(true);
    try {
      const ext = arquivoNF.name.split(".").pop() || "pdf";
      const path = `${pedido.id}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("notas_fiscais")
        .upload(path, arquivoNF, { contentType: "application/pdf", upsert: false });
      if (upErr) {
        console.error(upErr);
        toast.error("Falha no upload da NF: " + upErr.message);
        return;
      }
      const { data: pub } = supabase.storage.from("notas_fiscais").getPublicUrl(path);
      const url = pub.publicUrl;

      const { error: updErr } = await supabase
        .from("pedidos_nuvem")
        .update({ status_faturamento: "FATURADO", url_nota_fiscal: url })
        .eq("id", pedido.id);
      if (updErr) {
        console.error(updErr);
        toast.error("Erro ao atualizar pedido: " + updErr.message);
        return;
      }

      dispatchWebhook({
        evento: "ETAPA4_FATURAMENTO_NOTA_EMITIDA",
        pedido_id: pedido.id,
        cliente: cliente?.razao_social ?? pedido.cliente_nome ?? "—",
        vendedor: pedido.vendedor_nome,
        url_nota_fiscal: url,
      });

      toast.success("Faturamento concluído — Motorista será notificado.");
      onClose();
    } finally {
      setEnviando(false);
    }
  };

  const open = !!pedido;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Pedido — Faturamento
          </DialogTitle>
        </DialogHeader>

        {pedido && (
          <div className="space-y-5">
            {/* Cliente + Pedido */}
            <Card className="p-4 bg-muted/40">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Cliente</p>
                  <p className="font-bold">{cliente?.razao_social ?? pedido.cliente_nome}</p>
                  {cliente?.nome_fantasia && <p className="text-xs">Fantasia: {cliente.nome_fantasia}</p>}
                  {cliente?.cnpj && <p className="text-xs">CNPJ/CPF: {cliente.cnpj}</p>}
                  {cliente?.endereco && <p className="text-xs">{cliente.endereco}</p>}
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Pedido</p>
                  <p className="text-xs">Vendedor: <span className="font-semibold">{pedido.vendedor_nome}</span></p>
                  <p className="text-xs">Tipo de Faturamento: <span className="font-semibold">{extra?.tipo_faturamento ?? "—"}</span></p>
                  <p className="text-xs">Condição de Pagamento: <span className="font-semibold">{extra?.condicao_pagamento ?? "—"}</span></p>
                  <p className="text-xs">Cubagem Total: <span className="font-semibold">{Number(pedido.cubagem_total ?? 0).toFixed(2)} m³</span></p>
                </div>
              </div>
              {extra?.observacoes && (
                <div className="mt-3 pt-3 border-t border-border text-xs">
                  <p className="text-muted-foreground uppercase tracking-wide mb-1">Observações</p>
                  <p>{extra.observacoes}</p>
                </div>
              )}
            </Card>

            {/* Itens completos */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-4 h-4 text-primary" />
                <h3 className="font-semibold">Itens do Pedido</h3>
              </div>
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/60">
                      <tr className="text-left">
                        <th className="px-3 py-2 font-semibold">Código</th>
                        <th className="px-3 py-2 font-semibold">Descrição</th>
                        <th className="px-3 py-2 font-semibold text-center">Un.</th>
                        <th className="px-3 py-2 font-semibold text-right">Qtd.</th>
                        <th className="px-3 py-2 font-semibold text-right">Cubagem</th>
                        <th className="px-3 py-2 font-semibold">Tabela</th>
                        <th className="px-3 py-2 font-semibold text-right">Unitário</th>
                        <th className="px-3 py-2 font-semibold text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan={8} className="text-center py-6"><Loader2 className="w-5 h-5 animate-spin inline text-primary" /></td></tr>
                      ) : itens.length === 0 ? (
                        <tr><td colSpan={8} className="text-center py-6 text-muted-foreground">Sem itens</td></tr>
                      ) : itens.map(it => (
                        <tr key={it.id} className="border-t">
                          <td className="px-3 py-2 font-mono text-xs">{it.produtos_nuvem?.codigo ?? "—"}</td>
                          <td className="px-3 py-2">{it.produtos_nuvem?.descricao ?? "—"}</td>
                          <td className="px-3 py-2 text-center">{it.produtos_nuvem?.unidade ?? "UN"}</td>
                          <td className="px-3 py-2 text-right tabular-nums font-medium">{Number(it.quantidade).toFixed(0)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{Number(it.cubagem_item ?? 0).toFixed(4)}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{it.nome_tabela ?? "—"}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{fmtMoney(Number(it.preco_unitario ?? 0))}</td>
                          <td className="px-3 py-2 text-right tabular-nums font-semibold">{fmtMoney(Number(it.subtotal ?? 0))}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-primary/30 bg-primary/5">
                        <td colSpan={7} className="px-3 py-3 text-right font-bold text-primary">VALOR TOTAL</td>
                        <td className="px-3 py-3 text-right tabular-nums font-bold text-primary text-base">
                          {fmtMoney(Number(pedido.total ?? 0))}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Card>
            </div>
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="flex-1 flex items-center gap-2">
            <Upload className="w-4 h-4 text-muted-foreground shrink-0" />
            <Input
              ref={fileRef}
              type="file"
              accept="application/pdf"
              onChange={(e) => setArquivoNF(e.target.files?.[0] ?? null)}
              disabled={enviando}
              className="text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-2 justify-end">
            <Button variant="outline" onClick={onClose} disabled={enviando}>Fechar</Button>
            <Button onClick={handleGerarPDF} disabled={loading || enviando} variant="outline" className="gap-2">
              <FileDown className="w-4 h-4" />
              Gerar PDF
            </Button>
            <Button
              onClick={handleConcluirFaturamento}
              disabled={!arquivoNF || enviando}
              className={cn(
                "gap-2 transition-colors",
                arquivoNF && !enviando
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : "bg-muted text-muted-foreground cursor-not-allowed",
              )}
            >
              {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Concluir Faturamento
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PedidoFaturamentoDialog;
