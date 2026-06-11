import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Inbox, Search, RefreshCw, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import PedidoDetalhesDialog from "./PedidoDetalhesDialog";

interface Pedido {
  id: string;
  vendedor_nome: string;
  cliente_id: string;
  total: number;
  cubagem_total: number;
  status_transacao: string;
  created_at: string;
  cliente_nome?: string;
}

type Filtro = "todos" | "AGUARDANDO_PRECO" | "PRECIFICADO" | "VENDA_APROVADA" | "CANCELADO";

const STATUS_META: Record<string, { label: string; cls: string }> = {
  AGUARDANDO_PRECO: { label: "Aguardando Fábrica", cls: "bg-amber-500 hover:bg-amber-500 text-white" },
  PRECIFICADO: { label: "Disponível", cls: "bg-blue-600 hover:bg-blue-600 text-white" },
  VENDA_APROVADA: { label: "Liberado", cls: "bg-emerald-600 hover:bg-emerald-600 text-white" },
  CANCELADO: { label: "Cancelado", cls: "bg-slate-400 hover:bg-slate-400 text-white" },
};

const ROW_BG: Record<string, string> = {
  AGUARDANDO_PRECO: "bg-amber-50/50 dark:bg-amber-950/10",
  PRECIFICADO: "bg-blue-50/40 dark:bg-blue-950/10",
  VENDA_APROVADA: "bg-emerald-50/30 dark:bg-emerald-950/10",
  CANCELADO: "bg-slate-100/60 dark:bg-slate-900/30",
};

const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtData = (s: string) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

const InboxPedidos = () => {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");
  const [selecionado, setSelecionado] = useState<Pedido | null>(null);

  const carregar = async () => {
    setLoading(true);
    const { data: peds } = await supabase
      .from("pedidos_nuvem")
      .select("id, vendedor_nome, cliente_id, total, cubagem_total, status_transacao, created_at")
      .neq("status_transacao", "RASCUNHO_CARRETA")
      .neq("status_transacao", "AGUARDANDO_FECHAMENTO_CARGA")
      .order("created_at", { ascending: false })
      .limit(200);

    const lista = (peds ?? []) as Pedido[];
    const ids = [...new Set(lista.map(p => p.cliente_id).filter(Boolean))];
    const { data: cls } = ids.length
      ? await supabase.from("clientes_nuvem").select("id, razao_social, nome_fantasia").in("id", ids)
      : { data: [] as any[] };
    const map = new Map((cls ?? []).map((c: any) => [c.id, c.nome_fantasia || c.razao_social]));
    setPedidos(lista.map(p => ({ ...p, cliente_nome: map.get(p.cliente_id) ?? "—" })));
    setLoading(false);
  };

  useRealtimeRefresh({
    channelName: "pedidos-inbox",
    tables: ["pedidos_nuvem", "clientes_nuvem"],
    onRefresh: carregar,
    intervalMs: 20_000,
  });

  const filtrados = useMemo(() => {
    return pedidos.filter(p => {
      if (filtro !== "todos" && p.status_transacao !== filtro) return false;
      if (busca) {
        const q = busca.toLowerCase();
        if (!p.vendedor_nome.toLowerCase().includes(q) && !(p.cliente_nome ?? "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [pedidos, filtro, busca]);

  const counts = useMemo(() => ({
    todos: pedidos.length,
    aguardando: pedidos.filter(p => p.status_transacao === "AGUARDANDO_PRECO").length,
    precificado: pedidos.filter(p => p.status_transacao === "PRECIFICADO").length,
    aprovada: pedidos.filter(p => p.status_transacao === "VENDA_APROVADA").length,
    cancelado: pedidos.filter(p => p.status_transacao === "CANCELADO").length,
  }), [pedidos]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex items-center gap-2">
          <Inbox className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold text-foreground">Fila de Solicitações</h2>
        </div>
        <Button variant="outline" size="sm" onClick={carregar}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        {([
          { key: "todos", label: `Todos (${counts.todos})`, cls: "" },
          { key: "AGUARDANDO_PRECO", label: `Aguardando Fábrica (${counts.aguardando})`, cls: "bg-amber-500 hover:bg-amber-600 text-white" },
          { key: "PRECIFICADO", label: `Disponíveis (${counts.precificado})`, cls: "bg-blue-600 hover:bg-blue-700 text-white" },
          { key: "VENDA_APROVADA", label: `Liberados (${counts.aprovada})`, cls: "bg-emerald-600 hover:bg-emerald-700 text-white" },
          { key: "CANCELADO", label: `Cancelados (${counts.cancelado})`, cls: "bg-slate-500 hover:bg-slate-600 text-white" },
        ] as { key: Filtro; label: string; cls: string }[]).map(b => (
          <Button
            key={b.key}
            size="sm"
            variant={filtro === b.key ? "default" : "outline"}
            className={filtro === b.key ? b.cls : ""}
            onClick={() => setFiltro(b.key)}
          >
            {b.label}
          </Button>
        ))}
        <div className="relative flex-1 min-w-[220px] max-w-md ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por representante ou cliente..."
            value={busca}
            onChange={e => setBusca(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60">
              <tr className="text-left">
                <th className="px-4 py-3 font-semibold">Data</th>
                <th className="px-4 py-3 font-semibold">Representante</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold text-right">Cubagem (m³)</th>
                <th className="px-4 py-3 font-semibold text-right">Valor Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin inline text-primary" /></td></tr>
              ) : filtrados.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-muted-foreground">Nenhum pedido encontrado</td></tr>
              ) : filtrados.map(p => {
                const meta = STATUS_META[p.status_transacao] ?? { label: p.status_transacao, cls: "bg-slate-400 text-white" };
                const rowBg = ROW_BG[p.status_transacao] ?? "";
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelecionado(p)}
                    className={`border-t cursor-pointer transition-colors hover:bg-muted/40 ${rowBg}`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{fmtData(p.created_at)}</td>
                    <td className="px-4 py-3 font-medium">{p.vendedor_nome}</td>
                    <td className="px-4 py-3">{p.cliente_nome}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{Number(p.cubagem_total ?? 0).toFixed(2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold">{fmt(Number(p.total ?? 0))}</td>
                    <td className="px-4 py-3">
                      <Badge className={meta.cls}>{meta.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <PedidoDetalhesDialog
        pedidoId={selecionado?.id ?? null}
        status={selecionado?.status_transacao ?? ""}
        vendedor={selecionado?.vendedor_nome ?? ""}
        cliente={selecionado?.cliente_nome ?? ""}
        total={Number(selecionado?.total ?? 0)}
        cubagem={Number(selecionado?.cubagem_total ?? 0)}
        onClose={() => setSelecionado(null)}
        onValidated={carregar}
      />
    </div>
  );
};

export default InboxPedidos;
