import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FileText, Search, RefreshCw, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PedidoFaturamentoDialog from "./PedidoFaturamentoDialog";

interface Pedido {
  id: string;
  vendedor_nome: string;
  cliente_id: string;
  total: number;
  cubagem_total: number;
  status_transacao: string;
  created_at: string;
  notificado_faturamento_em: string | null;
  cliente_nome?: string;
}

const fmtMoney = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtData = (s: string | null) =>
  s ? new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

const InboxFaturamento = () => {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [selecionado, setSelecionado] = useState<Pedido | null>(null);

  const carregar = async () => {
    setLoading(true);
    const { data: peds } = await supabase
      .from("pedidos_nuvem")
      .select("id, vendedor_nome, cliente_id, total, cubagem_total, status_transacao, created_at, notificado_faturamento_em")
      .eq("status_faturamento", "PENDENTE")
      .order("notificado_faturamento_em", { ascending: false })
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

  useEffect(() => {
    carregar();
    const ch = supabase
      .channel("faturamento-inbox")
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos_nuvem" }, () => carregar())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const filtrados = useMemo(() => {
    if (!busca) return pedidos;
    const q = busca.toLowerCase();
    return pedidos.filter(p =>
      p.vendedor_nome.toLowerCase().includes(q) || (p.cliente_nome ?? "").toLowerCase().includes(q),
    );
  }, [pedidos, busca]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold text-foreground">Pedidos Aguardando Faturamento</h2>
          <Badge variant="secondary" className="ml-2">{filtrados.length}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar por vendedor ou cliente..." value={busca} onChange={e => setBusca(e.target.value)} className="pl-9" />
          </div>
          <Button variant="outline" size="sm" onClick={carregar}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60">
              <tr className="text-left">
                <th className="px-4 py-3 font-semibold">Notificado em</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Vendedor</th>
                <th className="px-4 py-3 font-semibold text-right">Cubagem (m³)</th>
                <th className="px-4 py-3 font-semibold text-right">Valor Total</th>
                <th className="px-4 py-3 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin inline text-primary" /></td></tr>
              ) : filtrados.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-muted-foreground">Nenhum pedido aguardando faturamento.</td></tr>
              ) : filtrados.map(p => (
                <tr key={p.id} className="border-t hover:bg-muted/40 transition-colors cursor-pointer" onClick={() => setSelecionado(p)}>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{fmtData(p.notificado_faturamento_em)}</td>
                  <td className="px-4 py-3 font-medium">{p.cliente_nome}</td>
                  <td className="px-4 py-3">{p.vendedor_nome}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{Number(p.cubagem_total ?? 0).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold">{fmtMoney(Number(p.total ?? 0))}</td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline">Detalhes</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PedidoFaturamentoDialog
        pedido={selecionado}
        onClose={() => setSelecionado(null)}
      />
    </div>
  );
};

export default InboxFaturamento;
