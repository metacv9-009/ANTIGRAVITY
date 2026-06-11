import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Loader2, Send, Truck, Package, FileDown } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { dispatchWebhook } from "@/utils/dispatchWebhook";
import { getTelefoneVendedor } from "@/data/vendedoresTelefones";
import { gerarPedidoPDF } from "@/utils/gerarPedidoPDF";

interface Pedido {
  id: string;
  vendedor_nome: string;
  cliente_id: string;
  total?: number;
  cubagem_total: number;
  status_transacao: string;
  data_previsao_logistica: string | null;
  observacao_logistica: string | null;
  cliente_nome?: string;
}

const fmtMoney = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDataCurta = (s: string | null) =>
  s ? new Date(s + "T00:00:00").toLocaleDateString("pt-BR") : "—";

interface Item {
  id: string;
  quantidade: number;
  cubagem_item: number;
  produtos_nuvem: { codigo: string; descricao: string; unidade: string | null } | null;
}

interface Props {
  pedido: Pedido | null;
  onClose: () => void;
  onSaved: () => void;
}

const PedidoLogisticaDialog = ({ pedido, onClose, onSaved }: Props) => {
  const [itens, setItens] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [obs, setObs] = useState("");

  useEffect(() => {
    if (!pedido) {
      setItens([]);
      setDate(undefined);
      setObs("");
      return;
    }
    setObs(pedido.observacao_logistica ?? "");
    setDate(pedido.data_previsao_logistica ? new Date(pedido.data_previsao_logistica + "T00:00:00") : undefined);

    const carregar = async () => {
      setLoading(true);
      // Apenas dados operacionais — NUNCA preço/subtotal/tabela.
      const { data } = await supabase
        .from("itens_pedido_nuvem")
        .select("id, quantidade, cubagem_item, produtos_nuvem(codigo, descricao, unidade)")
        .eq("pedido_id", pedido.id);
      setItens((data ?? []) as any);
      setLoading(false);
    };
    carregar();
  }, [pedido]);

  const handleSinalizar = async () => {
    if (!pedido) return;
    if (!date) {
      toast.error("Informe a data de previsão.");
      return;
    }
    setSaving(true);
    const dataIso = format(date, "yyyy-MM-dd");
    const currentUser = sessionStorage.getItem("currentUser") ?? "Logistica";

    const { error } = await supabase
      .from("pedidos_nuvem")
      .update({
        status_logistica: "PROGRAMADO",
        data_previsao_logistica: dataIso,
        observacao_logistica: obs || null,
        programado_em: new Date().toISOString(),
        programado_por: currentUser,
      })
      .eq("id", pedido.id);

    if (error) {
      console.error("[Logistica] Erro detalhado do Supabase:", error);
      toast.error("Erro ao salvar previsão: " + error.message);
      setSaving(false);
      return;
    }

    dispatchWebhook({
      evento: "ETAPA4_LOGISTICA_PREVISAO_DEFINIDA",
      pedido_id: pedido.id,
      cliente: pedido.cliente_nome ?? "",
      vendedor: pedido.vendedor_nome,
      vendedor_telefone: getTelefoneVendedor(pedido.vendedor_nome),
      data_previsao: dataIso,
      observacao: obs ?? "",
    });

    toast.success("Previsão sinalizada ao representante!");
    setSaving(false);
    onSaved();
  };

  const handleGerarRomaneio = async () => {
    if (!pedido) return;
    const { data: cli } = await supabase
      .from("clientes_nuvem")
      .select("razao_social, nome_fantasia, cnpj, endereco")
      .eq("id", pedido.cliente_id)
      .maybeSingle();

    gerarPedidoPDF(
      {
        numero: pedido.id.slice(0, 8).toUpperCase(),
        data_emissao: new Date(),
        cliente: {
          razao_social: cli?.razao_social ?? pedido.cliente_nome ?? "—",
          nome_fantasia: cli?.nome_fantasia ?? undefined,
          cnpj: cli?.cnpj ?? undefined,
          endereco: cli?.endereco ?? undefined,
        },
        vendedor_nome: pedido.vendedor_nome,
        itens: itens.map((it) => ({
          codigo: it.produtos_nuvem?.codigo ?? "—",
          descricao: it.produtos_nuvem?.descricao ?? "—",
          unidade: it.produtos_nuvem?.unidade ?? "UN",
          quantidade: Number(it.quantidade ?? 0),
          preco_unitario: 0,
          subtotal: 0,
          cubagem_item: Number(it.cubagem_item ?? 0),
        })),
        total: 0,
        cubagem_total: Number(pedido.cubagem_total ?? 0),
      },
      { modo: "logistica" },
    );
  };

  // A Logística agora apenas planeja e gera o Romaneio.
  // A coleta passou a ser responsabilidade do Motorista (botão "Caminhão Carregado / Em Rota").

  const open = !!pedido;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-primary" />
            Pedido — Logística
          </DialogTitle>
        </DialogHeader>

        {pedido && (
          <div className="space-y-5">
            {/* Cabeçalho operacional + dados de entrega */}
            <Card className="p-4 bg-muted/40">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Cliente</p>
                  <p className="font-semibold truncate">{pedido.cliente_nome}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Vendedor</p>
                  <p className="font-semibold truncate">{pedido.vendedor_nome}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Cubagem</p>
                  <p className="font-bold text-amber-700 dark:text-amber-400">
                    {Number(pedido.cubagem_total ?? 0).toFixed(2)} m³
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Valor Total</p>
                  <p className="font-bold text-emerald-700 dark:text-emerald-400">
                    {fmtMoney(Number(pedido.total ?? 0))}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">De Entrega</p>
                  <p className="font-bold text-blue-700 dark:text-blue-400">
                    {fmtDataCurta(pedido.data_previsao_logistica)}
                  </p>
                </div>
              </div>
            </Card>

            {/* Itens — apenas operacional */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-4 h-4 text-primary" />
                <h3 className="font-semibold">Itens do Pedido</h3>
              </div>
              <Card className="overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/60">
                    <tr className="text-left">
                      <th className="px-3 py-2 font-semibold">Código</th>
                      <th className="px-3 py-2 font-semibold">Descrição</th>
                      <th className="px-3 py-2 font-semibold text-center">Un.</th>
                      <th className="px-3 py-2 font-semibold text-right">Qtd.</th>
                      <th className="px-3 py-2 font-semibold text-right">Cubagem (m³)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={5} className="text-center py-6"><Loader2 className="w-5 h-5 animate-spin inline text-primary" /></td></tr>
                    ) : itens.length === 0 ? (
                      <tr><td colSpan={5} className="text-center py-6 text-muted-foreground">Sem itens</td></tr>
                    ) : itens.map(it => (
                      <tr key={it.id} className="border-t">
                        <td className="px-3 py-2 font-mono text-xs">{it.produtos_nuvem?.codigo ?? "—"}</td>
                        <td className="px-3 py-2">{it.produtos_nuvem?.descricao ?? "—"}</td>
                        <td className="px-3 py-2 text-center">{it.produtos_nuvem?.unidade ?? "UN"}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">{Number(it.quantidade).toFixed(0)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{Number(it.cubagem_item ?? 0).toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>

            {/* Programação — oculta no histórico (MERCADORIA_COLETADA) */}
            {!['MERCADORIA_COLETADA', 'ETAPA5_MOTORISTA_COLETOU_FABRICA', 'EM_ROTA', 'ENTREGUE'].includes(pedido.status_transacao) && (
            <Card className="p-4 border-primary/30 bg-primary/5">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-primary" />
                Programar Entrega/Retirada
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Previsão de Retirada na Fábrica / Entrega *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP", { locale: ptBR }) : <span>Selecione a data</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                        locale={ptBR}
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>Observações da Frota/Transporte</Label>
                  <Textarea
                    value={obs}
                    onChange={(e) => setObs(e.target.value)}
                    placeholder="Ex.: Entrega manhã, descarga manual..."
                    rows={3}
                  />
                </div>
              </div>
            </Card>
            )}
          </div>
        )}

        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>Fechar</Button>
          <Button variant="outline" onClick={handleGerarRomaneio} disabled={saving || loading} className="gap-2">
            <FileDown className="w-4 h-4" />
            Gerar PDF (Romaneio)
          </Button>
          {pedido && !['MERCADORIA_COLETADA', 'ETAPA5_MOTORISTA_COLETOU_FABRICA', 'EM_ROTA', 'ENTREGUE'].includes(pedido.status_transacao) && (
            <Button onClick={handleSinalizar} disabled={saving || !date} className="gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Sinalizar Previsão ao Representante
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PedidoLogisticaDialog;
