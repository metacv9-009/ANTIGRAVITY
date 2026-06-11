import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Truck, Search, RefreshCw, Loader2, FileDown, DollarSign, Package, CalendarDays } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import PedidoLogisticaDialog from "./PedidoLogisticaDialog";
import DialogAgruparCarreta from "./DialogAgruparCarreta";

interface Pedido {
  id: string;
  vendedor_nome: string;
  cliente_id: string;
  total: number;
  cubagem_total: number;
  status_transacao: string;
  created_at: string;
  data_previsao_logistica: string | null;
  observacao_logistica: string | null;
  url_pedido_compra?: string | null;
  cliente_nome?: string;
}

interface Props {
  modo: "VENDA_APROVADA" | "PROGRAMADO_LOGISTICA" | "LIBERADO_COLETA" | "MERCADORIA_COLETADA";
}

async function baixarArquivoForcado(url: string, nomeArquivo: string) {
  try {
    const resp = await fetch(url);
    const blob = await resp.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = nomeArquivo;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch (e) {
    console.error("Erro ao baixar arquivo:", e);
  }
}

const fmtData = (s: string) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const fmtDataCurta = (s: string) => new Date(s + "T00:00:00").toLocaleDateString("pt-BR");
const fmtMoney = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

const InboxLogistica = ({ modo }: Props) => {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [selecionado, setSelecionado] = useState<Pedido | null>(null);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [dialogCarretaOpen, setDialogCarretaOpen] = useState(false);

  const carregar = async () => {
    setLoading(true);
    let q = supabase
      .from("pedidos_nuvem")
      .select("id, vendedor_nome, cliente_id, total, cubagem_total, status_transacao, created_at, data_previsao_logistica, observacao_logistica, url_pedido_compra");

    if (modo === "VENDA_APROVADA") {
      q = q.eq("status_logistica", "PENDENTE");
    } else if (modo === "PROGRAMADO_LOGISTICA") {
      q = q.eq("status_logistica", "PROGRAMADO").neq("status_compras", "LIBERADO");
    } else if (modo === "LIBERADO_COLETA") {
      q = q.eq("status_compras", "LIBERADO").eq("status_logistica", "PROGRAMADO");
    } else {
      q = q.eq("status_logistica", "COLETADO");
    }

    const { data: peds } = await q.order("created_at", { ascending: false }).limit(200);

    const lista = (peds ?? []) as Pedido[];
    const ids = [...new Set(lista.map(p => p.cliente_id).filter(Boolean))];
    const { data: cls } = ids.length
      ? await supabase.from("clientes_nuvem").select("id, razao_social, nome_fantasia").in("id", ids)
      : { data: [] as any[] };
    const map = new Map((cls ?? []).map((c: any) => [c.id, c.nome_fantasia || c.razao_social]));
    setPedidos(lista.map(p => ({ ...p, cliente_nome: map.get(p.cliente_id) ?? "—" })));
    setLoading(false);
  };

  useEffect(() => {
    carregar();
    const ch = supabase
      .channel(`pedidos-logistica-${modo}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos_nuvem" }, () => carregar())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo]);

  const toggleTodos = () => {
    if (selecionados.size === filtrados.length && filtrados.length > 0) {
      setSelecionados(new Set());
    } else {
      setSelecionados(new Set(filtrados.map(p => p.id)));
    }
  };

  const filtrados = useMemo(() => {
    return pedidos.filter(p => {
      if (busca) {
        const q = busca.toLowerCase();
        if (!p.vendedor_nome.toLowerCase().includes(q) && !(p.cliente_nome ?? "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [pedidos, busca]);

  const totais = useMemo(() => {
    const valor = filtrados.reduce((acc, p) => acc + Number(p.total ?? 0), 0);
    const cub = filtrados.reduce((acc, p) => acc + Number(p.cubagem_total ?? 0), 0);
    return { qtd: filtrados.length, valor, cub };
  }, [filtrados]);

  const tituloEntrega =
    modo === "VENDA_APROVADA" ? "Aguardando Programação"
    : modo === "PROGRAMADO_LOGISTICA" ? "Programados para Entrega"
    : modo === "LIBERADO_COLETA" ? "Liberados para Coleta"
    : "Coletados / Em Entrega";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex items-center gap-2">
          <Truck className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold text-foreground">
            {modo === "VENDA_APROVADA"
      ? "Pedidos Aprovados — Aguardando Programação"
              : modo === "PROGRAMADO_LOGISTICA"
              ? "Pedidos Programados"
              : modo === "LIBERADO_COLETA"
              ? "Liberados para Coleta na Fábrica"
              : "Histórico — Coletados, em rota e entregues"}
          </h2>
          <Badge variant="secondary" className="ml-2">{filtrados.length}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar por vendedor ou cliente..." value={busca} onChange={e => setBusca(e.target.value)} className="pl-9" />
          </div>
          {selecionados.size > 0 && (
            <Button onClick={() => setDialogCarretaOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
              <Truck className="w-4 h-4 mr-2" />
              Agrupar ({selecionados.size})
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={carregar}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Totalizadores de Entrega */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4 border-l-4 border-l-primary">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Package className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">{tituloEntrega}</p>
              <p className="text-2xl font-bold text-foreground tabular-nums">{totais.qtd}</p>
              <p className="text-[11px] text-muted-foreground">pedidos</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-l-4 border-l-amber-500">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <Truck className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Cubagem da Entrega</p>
              <p className="text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">{totais.cub.toFixed(2)}</p>
              <p className="text-[11px] text-muted-foreground">m³</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-l-4 border-l-emerald-500">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10">
              <DollarSign className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Valor Total da Entrega</p>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{fmtMoney(totais.valor)}</p>
              <p className="text-[11px] text-muted-foreground">somatório R$</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60">
              <tr className="text-left">
                <th className="px-4 py-3 w-10 text-center">
                  <Checkbox 
                    checked={filtrados.length > 0 && selecionados.size === filtrados.length}
                    onCheckedChange={toggleTodos}
                    aria-label="Selecionar todos"
                  />
                </th>
                <th className="px-4 py-3 font-semibold">Data Pedido</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Vendedor</th>
                <th className="px-4 py-3 font-semibold text-right">Cubagem (m³)</th>
                <th className="px-4 py-3 font-semibold text-right">Valor Total</th>
                <th className="px-4 py-3 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" /> De Entrega
                  </span>
                </th>
                <th className="px-4 py-3 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin inline text-primary" /></td></tr>
              ) : filtrados.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-10 text-muted-foreground">Nenhum pedido</td></tr>
              ) : filtrados.map(p => (
                <tr key={p.id} className="border-t hover:bg-muted/40 transition-colors cursor-pointer" onClick={() => modo !== "LIBERADO_COLETA" && setSelecionado(p)}>
                  <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                    <Checkbox 
                      checked={selecionados.has(p.id)}
                      onCheckedChange={() => {
                        const next = new Set(selecionados);
                        if (next.has(p.id)) next.delete(p.id);
                        else next.add(p.id);
                        setSelecionados(next);
                      }}
                    />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{fmtData(p.created_at)}</td>
                  <td className="px-4 py-3 font-medium">{p.cliente_nome}</td>
                  <td className="px-4 py-3">{p.vendedor_nome}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold text-amber-700 dark:text-amber-400">
                    {Number(p.cubagem_total ?? 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    {fmtMoney(Number(p.total ?? 0))}
                  </td>
                  <td className="px-4 py-3">
                    {p.data_previsao_logistica
                      ? <Badge className="bg-blue-600 hover:bg-blue-600 text-white">{fmtDataCurta(p.data_previsao_logistica)}</Badge>
                      : <span className="text-muted-foreground text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {modo === "LIBERADO_COLETA" ? (
                      p.url_pedido_compra ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            baixarArquivoForcado(p.url_pedido_compra!, `Pedido_Compra_Fabrica_${p.id.slice(0, 8)}.pdf`);
                          }}
                          className="gap-1"
                        >
                          <FileDown className="w-3 h-3" />
                          Baixar Pedido de Compra
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Sem PDF</span>
                      )
                    ) : (
                      <Button size="sm" variant="outline">Detalhes</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PedidoLogisticaDialog
        pedido={selecionado}
        onClose={() => setSelecionado(null)}
        onSaved={() => { setSelecionado(null); carregar(); }}
      />

      <DialogAgruparCarreta
        open={dialogCarretaOpen}
        onOpenChange={setDialogCarretaOpen}
        pedidosIds={Array.from(selecionados)}
        onSucesso={() => {
          setSelecionados(new Set());
          carregar();
        }}
      />
    </div>
  );
};

export default InboxLogistica;
