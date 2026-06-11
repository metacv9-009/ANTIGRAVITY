import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ItemPedido } from "./CatalogoProdutos";
import { Send, Zap } from "lucide-react";
import { dispatchWebhook } from "@/utils/dispatchWebhook";
import { getTelefoneVendedor } from "@/data/vendedoresTelefones";

interface CheckoutProps {
  clienteId: string;
  clienteNome: string;
  vendedorNome: string;
  observacoes: string;
  itens: ItemPedido[];
  onBack: () => void;
  onComplete: () => void;
}

const Checkout = ({ clienteId, clienteNome, vendedorNome, observacoes, itens, onBack, onComplete }: CheckoutProps) => {
  const [syncing, setSyncing] = useState(false);

  const total = itens.reduce((acc, i) => acc + i.subtotal, 0);
  const cubagemTotal = itens.reduce((acc, i) => acc + i.cubagem_item, 0);

  const handleSync = async () => {
    setSyncing(true);
    try {
      // Novo fluxo: pedido vai primeiro para Compras (Aguardando Fábrica) confirmar disponibilidade.
      const { data: pedido, error: pedidoErr } = await supabase.from("pedidos_nuvem").insert({
        cliente_id: clienteId,
        vendedor_nome: vendedorNome,
        tipo_faturamento: "orcamento",
        status_transacao: "AGUARDANDO_PRECO",
        observacoes,
        total,
        cubagem_total: cubagemTotal,
        status: "aprovado",
      } as any).select("id").single();

      if (pedidoErr || !pedido) throw pedidoErr;

      const itensInsert = itens.map(i => ({
        pedido_id: pedido.id,
        produto_id: i.produto_id,
        tabela_preco_id: null,
        nome_tabela: i.nome_tabela,
        quantidade: i.quantidade,
        preco_unitario: i.preco_unitario,
        subtotal: i.subtotal,
        cubagem_item: i.cubagem_item,
      }));

      const { error: itensErr } = await supabase.from("itens_pedido_nuvem").insert(itensInsert);
      if (itensErr) throw itensErr;

      dispatchWebhook({
        evento: "ETAPA1_ORCAMENTO_CRIADO",
        pedido_id: pedido.id,
        vendedor: vendedorNome,
        vendedor_telefone: getTelefoneVendedor(vendedorNome),
        cliente: clienteNome,
        cubagem_total: Number(cubagemTotal.toFixed(4)),
      });

      toast.success("Pedido enviado para a Fábrica confirmar disponibilidade.");
      onComplete();
    } catch (err) {
      toast.error("Erro ao enviar pedido");
      console.error(err);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-4 border-2 border-amber-500/40 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-bold text-foreground">Envio para a Fábrica</p>
            <p className="text-xs text-muted-foreground mt-1">
              O pedido será enviado ao setor de Compras para a Fábrica confirmar a disponibilidade dos produtos. Você será notificado quando estiver liberado.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-4 space-y-2">
        <p className="text-sm text-muted-foreground">Resumo</p>
        <p className="text-sm"><strong>Cliente:</strong> {clienteNome}</p>
        <p className="text-sm"><strong>Itens:</strong> {itens.length}</p>
        <p className="text-sm"><strong>Cubagem:</strong> {cubagemTotal.toFixed(4)} m³</p>
        <p className="text-sm"><strong>Total:</strong> R$ {total.toFixed(2).replace(".", ",")}</p>
      </Card>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1" disabled={syncing}>Voltar</Button>
        <Button onClick={handleSync} disabled={syncing} className="flex-1 bg-amber-600 hover:bg-amber-700 text-white">
          <Send className="w-4 h-4 mr-2" />
          {syncing ? "Enviando..." : "Enviar para Fábrica"}
        </Button>
      </div>
    </div>
  );
};

export default Checkout;
