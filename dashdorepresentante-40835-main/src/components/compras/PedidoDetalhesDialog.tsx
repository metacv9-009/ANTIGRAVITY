import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PackageCheck, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { dispatchWebhook } from "@/utils/dispatchWebhook";
import { getTelefoneVendedor } from "@/data/vendedoresTelefones";
import { TABELA_MODIFIERS } from "@/utils/precificacao";

interface Item {
  id: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
  cubagem_item: number;
  produto_id: string;
  tabela_preco_id: string | null;
  nome_tabela?: string;
  descricao?: string;
}

interface Props {
  pedidoId: string | null;
  status: string;
  vendedor: string;
  cliente: string;
  total: number;
  cubagem: number;
  onClose: () => void;
  onValidated: () => void;
}

const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

const labelTabela = (nome?: string) =>
  nome ? (TABELA_MODIFIERS.find(t => t.nome === nome)?.label ?? nome) : "—";

const PedidoDetalhesDialog = ({ pedidoId, status, vendedor, cliente, total, cubagem, onClose, onValidated }: Props) => {
  const [itens, setItens] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [previsaoDias, setPrevisaoDias] = useState<string>("");

  useEffect(() => {
    if (!pedidoId) {
      setPrevisaoDias("");
      return;
    }
    setLoading(true);
    (async () => {
      const { data } = await supabase
        .from("itens_pedido_nuvem")
        .select("id, quantidade, preco_unitario, subtotal, cubagem_item, produto_id, tabela_preco_id, nome_tabela")
        .eq("pedido_id", pedidoId);

      const itensRaw = (data ?? []) as Item[];
      const prodIds = [...new Set(itensRaw.map(i => i.produto_id))];

      const { data: prods } = prodIds.length
        ? await supabase
            .from("produtos_nuvem")
            .select("id, descricao")
            .in("id", prodIds)
        : { data: [] as any[] };

      const prodMap = new Map((prods ?? []).map((p: any) => [p.id, p]));

      setItens(itensRaw.map(i => ({ ...i, descricao: prodMap.get(i.produto_id)?.descricao ?? "—" })));
      setLoading(false);
    })();
  }, [pedidoId]);

  const confirmarDisponibilidade = async () => {
    if (!pedidoId) return;
    const dias = previsaoDias.trim() === "" ? null : Math.max(0, parseInt(previsaoDias, 10) || 0);
    setValidating(true);
    const { error } = await supabase
      .from("pedidos_nuvem")
      .update({ status_transacao: "PRECIFICADO", previsao_entrega_dias: dias })
      .eq("id", pedidoId);
    setValidating(false);
    if (error) {
      toast.error("Falha ao confirmar disponibilidade: " + error.message);
      return;
    }

    dispatchWebhook({
      evento: "ETAPA2_ORCAMENTO_PRECIFICADO",
      pedido_id: pedidoId,
      vendedor,
      vendedor_telefone: getTelefoneVendedor(vendedor),
      cliente,
      novo_total: Number(Number(total).toFixed(2)),
    });

    toast.success("Disponibilidade confirmada! Representante será notificado.");
    onValidated();
    onClose();
  };

  const renderStatusBadge = () => {
    switch (status) {
      case "AGUARDANDO_PRECO":
        return <Badge className="bg-amber-500 hover:bg-amber-500 text-white">Aguardando Fábrica</Badge>;
      case "PRECIFICADO":
        return <Badge className="bg-blue-600 hover:bg-blue-600 text-white">Disponível</Badge>;
      case "VENDA_APROVADA":
        return <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white">Liberado</Badge>;
      case "CANCELADO":
        return <Badge className="bg-slate-400 hover:bg-slate-400 text-white">Cancelado</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <Dialog open={!!pedidoId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Detalhes do Pedido
            {renderStatusBadge()}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-2 text-sm">
          <div><p className="text-muted-foreground text-xs">Representante</p><p className="font-semibold">{vendedor}</p></div>
          <div><p className="text-muted-foreground text-xs">Cliente</p><p className="font-semibold">{cliente}</p></div>
          <div><p className="text-muted-foreground text-xs">Cubagem</p><p className="font-semibold">{cubagem.toFixed(2)} m³</p></div>
          <div><p className="text-muted-foreground text-xs">Valor Total</p><p className="font-semibold text-primary">{fmt(total)}</p></div>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left">
                <th className="px-3 py-2 font-semibold">Produto</th>
                <th className="px-3 py-2 font-semibold">Tabela</th>
                <th className="px-3 py-2 font-semibold text-right">Qtd</th>
                <th className="px-3 py-2 font-semibold text-right">Preço Un.</th>
                <th className="px-3 py-2 font-semibold text-right">Subtotal</th>
                <th className="px-3 py-2 font-semibold text-right">Cub.</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-6"><Loader2 className="w-5 h-5 animate-spin inline" /></td></tr>
              ) : itens.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-6 text-muted-foreground">Nenhum item</td></tr>
              ) : itens.map(it => (
                <tr key={it.id} className="border-t">
                  <td className="px-3 py-2">{it.descricao}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{labelTabela(it.nome_tabela)}</td>
                  <td className="px-3 py-2 text-right">{it.quantidade}</td>
                  <td className="px-3 py-2 text-right">{fmt(it.preco_unitario)}</td>
                  <td className="px-3 py-2 text-right font-semibold">{fmt(it.subtotal)}</td>
                  <td className="px-3 py-2 text-right">{Number(it.cubagem_item).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {status === "AGUARDANDO_PRECO" && (
          <div className="rounded-lg border bg-muted/30 p-3 mt-2">
            <Label htmlFor="previsao-dias" className="text-xs font-semibold text-foreground">
              Previsão de entrega (dias) — opcional
            </Label>
            <Input
              id="previsao-dias"
              type="number"
              min={0}
              placeholder="Ex.: 5"
              value={previsaoDias}
              onChange={(e) => setPrevisaoDias(e.target.value)}
              className="mt-1 max-w-[160px]"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Informe os dias estimados pela fábrica para disponibilizar os produtos. Pode ficar em branco.
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          {status === "AGUARDANDO_PRECO" && (
            <Button onClick={confirmarDisponibilidade} disabled={validating} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {validating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <PackageCheck className="w-4 h-4 mr-2" />}
              Confirmar Disponibilidade
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PedidoDetalhesDialog;
