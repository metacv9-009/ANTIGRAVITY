import { useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { PackageCheck, Loader2, RefreshCw, Upload, CheckCircle2, FileDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { toast } from "sonner";
import { dispatchWebhook } from "@/utils/dispatchWebhook";
import { cn } from "@/lib/utils";

interface Pedido {
  id: string;
  vendedor_nome: string;
  cliente_id: string;
  cubagem_total: number;
  data_previsao_logistica: string | null;
  url_pedido_compra: string | null;
  created_at: string;
  cliente_nome?: string;
}

const fmtData = (s: string) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const fmtDataCurta = (s: string | null) =>
  s ? new Date(s + "T00:00:00").toLocaleDateString("pt-BR") : "—";

const LiberarColeta = () => {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [selecionado, setSelecionado] = useState<Pedido | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const carregar = async () => {
    setLoading(true);
    const { data: peds } = await supabase
      .from("pedidos_nuvem")
      .select("id, vendedor_nome, cliente_id, cubagem_total, data_previsao_logistica, url_pedido_compra, created_at")
      .eq("status_compras", "PENDENTE")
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
    channelName: "liberar-coleta",
    tables: ["pedidos_nuvem", "clientes_nuvem"],
    onRefresh: carregar,
    intervalMs: 20_000,
  });

  const fechar = () => {
    setSelecionado(null);
    setArquivo(null);
  };

  const handleConcluir = async () => {
    if (!selecionado || !arquivo) return;
    setEnviando(true);
    try {
      const ext = arquivo.name.split(".").pop() || "pdf";
      const path = `${selecionado.id}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("pedidos_compra")
        .upload(path, arquivo, { contentType: "application/pdf", upsert: false });
      if (upErr) {
        console.error(upErr);
        toast.error("Falha no upload do Pedido de Compra: " + upErr.message);
        return;
      }
      const { data: pub } = supabase.storage.from("pedidos_compra").getPublicUrl(path);
      const url = pub.publicUrl;

      const { error: updErr } = await supabase
        .from("pedidos_nuvem")
        .update({ status_compras: "LIBERADO", url_pedido_compra: url })
        .eq("id", selecionado.id);
      if (updErr) {
        console.error(updErr);
        toast.error("Erro ao liberar coleta: " + updErr.message);
        return;
      }

      dispatchWebhook({
        evento: "ETAPA4_COMPRAS_PEDIDO_LIBERADO",
        pedido_id: selecionado.id,
        cliente: selecionado.cliente_nome ?? "—",
        vendedor: selecionado.vendedor_nome,
        url_pedido_compra: url,
      });

      toast.success("Coleta liberada — Logística e Motorista notificados.");
      fechar();
      carregar();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold text-foreground">Dar Entrada e Liberar Coleta</h2>
          <Badge variant="secondary" className="ml-2">{pedidos.length}</Badge>
        </div>
        <Button variant="outline" size="sm" onClick={carregar}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60">
              <tr className="text-left">
                <th className="px-4 py-3 font-semibold">Data Pedido</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Vendedor</th>
                <th className="px-4 py-3 font-semibold text-right">Cubagem (m³)</th>
                <th className="px-4 py-3 font-semibold">Previsão</th>
                <th className="px-4 py-3 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin inline text-primary" /></td></tr>
              ) : pedidos.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-muted-foreground">Nenhum pedido aguardando liberação</td></tr>
              ) : pedidos.map(p => (
                <tr key={p.id} className="border-t hover:bg-muted/40 transition-colors cursor-pointer" onClick={() => setSelecionado(p)}>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{fmtData(p.created_at)}</td>
                  <td className="px-4 py-3 font-medium">{p.cliente_nome}</td>
                  <td className="px-4 py-3">{p.vendedor_nome}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold text-amber-700 dark:text-amber-400">
                    {Number(p.cubagem_total ?? 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className="bg-blue-600 hover:bg-blue-600 text-white">{fmtDataCurta(p.data_previsao_logistica)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline">Liberar Coleta</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={!!selecionado} onOpenChange={(v) => { if (!v) fechar(); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-primary" />
              Liberar Coleta na Fábrica
            </DialogTitle>
          </DialogHeader>

          {selecionado && (
            <div className="space-y-4">
              <Card className="p-4 bg-muted/40">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Cliente</p>
                    <p className="font-semibold">{selecionado.cliente_nome}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Vendedor</p>
                    <p className="font-semibold">{selecionado.vendedor_nome}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Cubagem Total</p>
                    <p className="font-bold text-amber-700 dark:text-amber-400">
                      {Number(selecionado.cubagem_total ?? 0).toFixed(2)} m³
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-4 border-primary/30 bg-primary/5">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-primary" />
                  Anexar Pedido de Compra (PDF)
                </h3>
                <p className="text-xs text-muted-foreground mb-3">
                  Anexe o PDF do Pedido de Compra emitido para a fábrica. Este documento será baixado pelo motorista no momento da retirada.
                </p>
                <Input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
                  disabled={enviando}
                />
                {selecionado.url_pedido_compra && !arquivo && (
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <FileDown className="w-3 h-3" />
                    <a
                      href={selecionado.url_pedido_compra}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline"
                    >
                      Pedido de Compra atual já anexado
                    </a>
                  </div>
                )}
              </Card>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={fechar} disabled={enviando}>Fechar</Button>
            <Button
              onClick={handleConcluir}
              disabled={!arquivo || enviando}
              className={cn(
                "gap-2",
                arquivo && !enviando ? "bg-green-600 hover:bg-green-700 text-white" : "",
              )}
            >
              {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Concluir Compra e Liberar Coleta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LiberarColeta;
