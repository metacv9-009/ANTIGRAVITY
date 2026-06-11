import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Truck, FileText, CheckCircle2, LogOut, Loader2, Package, AlertTriangle } from "lucide-react";
import grupoAlperLogo from "@/assets/grupo-alper-logo.png";
import { dispatchWebhook } from "@/utils/dispatchWebhook";
import { getTelefoneVendedor } from "@/data/vendedoresTelefones";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";

interface Pedido {
  id: string;
  vendedor_nome: string;
  cliente_id: string;
  cubagem_total: number;
  url_nota_fiscal: string | null;
  url_pedido_compra: string | null;
  status_transacao: string;
  cliente_nome?: string;
}

interface ClienteResumo {
  id: string;
  razao_social: string;
  nome_fantasia: string | null;
}

const PainelMotorista = () => {
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [conferidos, setConferidos] = useState<Record<string, boolean>>({});
  const [entregando, setEntregando] = useState<Record<string, boolean>>({});
  const [baixandoNF, setBaixandoNF] = useState<Record<string, boolean>>({});
  const [pedidoFinalizando, setPedidoFinalizando] = useState<Pedido | null>(null);
  const [confirmouEntrega, setConfirmouEntrega] = useState(false);

  const currentUser = sessionStorage.getItem("currentUser");

  useEffect(() => {
    if (currentUser !== "Motorista") {
      navigate("/");
    }
  }, [currentUser, navigate]);

  const carregar = async () => {
    setLoading(true);
    const { data: peds, error } = await supabase
      .from("pedidos_nuvem")
      .select("id, vendedor_nome, cliente_id, cubagem_total, url_nota_fiscal, url_pedido_compra, status_transacao")
      .in("status_transacao", ["LIBERADO_COLETA", "FATURADO", "EM_ROTA"])
      .order("created_at", { ascending: true });

    if (error) {
      console.error(error);
      toast.error("Erro ao carregar pedidos");
      setLoading(false);
      return;
    }

    const list = (peds ?? []) as Pedido[];
    const ids = Array.from(new Set(list.map((p) => p.cliente_id)));
    if (ids.length > 0) {
      const { data: clientes } = await supabase
        .from("clientes_nuvem")
        .select("id, razao_social, nome_fantasia")
        .in("id", ids);
      const map = new Map(((clientes ?? []) as ClienteResumo[]).map((c) => [c.id, c.nome_fantasia || c.razao_social]));
      list.forEach((p) => (p.cliente_nome = map.get(p.cliente_id) ?? "—"));
    }
    setPedidos(list);
    setLoading(false);
  };

  useEffect(() => {
    carregar();
    const ch = supabase
      .channel("painel-motorista")
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos_nuvem" }, () => carregar())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSair = () => {
    sessionStorage.removeItem("currentUser");
    navigate("/");
  };

  const handleBaixarArquivo = async (url: string | null, pedidoId: string, nomeArquivo: string) => {
    if (!url) return;
    setBaixandoNF((s) => ({ ...s, [pedidoId]: true }));
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Falha ao baixar o arquivo");
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = nomeArquivo;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      toast.success("Download iniciado!");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao baixar o arquivo. Tente novamente.");
      window.open(url, "_blank");
    } finally {
      setBaixandoNF((s) => ({ ...s, [pedidoId]: false }));
    }
  };

  const [embarcando, setEmbarcando] = useState<Record<string, boolean>>({});

  const handleEmRota = async (p: Pedido) => {
    setEmbarcando((s) => ({ ...s, [p.id]: true }));
    try {
      const { error } = await supabase
        .from("pedidos_nuvem")
        .update({
          status_transacao: "EM_ROTA",
          status_logistica: "COLETADO",
          coletado_em: new Date().toISOString(),
          coletado_por: "Motorista",
        })
        .eq("id", p.id);
      if (error) {
        console.error(error);
        toast.error("Erro ao registrar coleta: " + error.message);
        return;
      }
      dispatchWebhook({
        evento: "ETAPA5_MOTORISTA_COLETOU_FABRICA",
        pedido_id: p.id,
        vendedor: p.vendedor_nome,
        vendedor_telefone: getTelefoneVendedor(p.vendedor_nome),
        cliente: p.cliente_nome ?? "—",
        cubagem_total: Number(p.cubagem_total ?? 0),
      });
      toast.success("Coleta registrada! Compras e Logística avisados.");
      setPedidos((curr) => curr.map((x) => (x.id === p.id ? { ...x, status_transacao: "EM_ROTA" } : x)));
    } finally {
      setEmbarcando((s) => ({ ...s, [p.id]: false }));
    }
  };

  const handleColetadoFabrica = async (p: Pedido) => {
    setEmbarcando((s) => ({ ...s, [p.id]: true }));
    try {
      const { error } = await supabase
        .from("pedidos_nuvem")
        .update({
          status_transacao: "ETAPA5_MOTORISTA_COLETOU_FABRICA",
          status_logistica: "COLETADO",
          coletado_em: new Date().toISOString(),
          coletado_por: "Motorista",
        })
        .eq("id", p.id);
      if (error) {
        console.error(error);
        toast.error("Erro ao registrar coleta: " + error.message);
        return;
      }
      dispatchWebhook({
        evento: "ETAPA5_MOTORISTA_COLETOU_FABRICA",
        pedido_id: p.id,
        vendedor: p.vendedor_nome,
        vendedor_telefone: getTelefoneVendedor(p.vendedor_nome),
        cliente: p.cliente_nome ?? "—",
        cubagem_total: Number(p.cubagem_total ?? 0),
      });
      toast.success("Coleta registrada! Aguardando faturamento da NF.");
      setPedidos((curr) => curr.filter((x) => x.id !== p.id));
    } finally {
      setEmbarcando((s) => ({ ...s, [p.id]: false }));
    }
  };

  const handleEntregar = async (p: Pedido) => {
    setEntregando((s) => ({ ...s, [p.id]: true }));
    try {
      const { error } = await supabase
        .from("pedidos_nuvem")
        .update({
          status_transacao: "ENTREGUE",
          entregue_em: new Date().toISOString(),
          entregue_por: "Motorista",
        })
        .eq("id", p.id);

      if (error) {
        console.error(error);
        toast.error("Erro ao confirmar entrega: " + error.message);
        return;
      }

      dispatchWebhook({
        evento: "ETAPA6_MOTORISTA_ENTREGOU_CLIENTE",
        pedido_id: p.id,
        vendedor: p.vendedor_nome,
        vendedor_telefone: getTelefoneVendedor(p.vendedor_nome),
        cliente: p.cliente_nome ?? "—",
        cubagem_total: Number(p.cubagem_total ?? 0),
      });

      toast.success("Entrega confirmada!");
      setPedidos((curr) => curr.filter((x) => x.id !== p.id));
      setPedidoFinalizando(null);
      setConfirmouEntrega(false);
    } finally {
      setEntregando((s) => ({ ...s, [p.id]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-primary text-primary-foreground shadow-md sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={grupoAlperLogo} alt="Alper" className="h-8 bg-white rounded p-1 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm font-semibold flex items-center gap-1.5 truncate">
                <Truck className="w-4 h-4 shrink-0" />
                Motorista
              </h1>
              <p className="text-[11px] opacity-80 truncate">Cargas prontas para entrega</p>
            </div>
          </div>
          <button
            onClick={handleSair}
            aria-label="Sair"
            className="p-2 rounded-full hover:bg-white/10 transition-colors shrink-0"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-5">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : pedidos.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center">
            <Package className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-base font-semibold">Nenhuma carga no momento</p>
            <p className="text-sm text-muted-foreground mt-1">Aguardando liberação de coletas ou faturamentos.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {pedidos.map((p) => {
              const numero = p.id.slice(0, 8).toUpperCase();
              const ok = !!conferidos[p.id];
              const isEntregando = !!entregando[p.id];
              const isEmbarcando = !!embarcando[p.id];
              const isBaixando = !!baixandoNF[p.id];
              const liberadoFabrica = p.status_transacao === "LIBERADO_COLETA";
              const faturado = p.status_transacao === "FATURADO";
              const emRota = p.status_transacao === "EM_ROTA";

              const statusBadge = liberadoFabrica
                ? { label: "RETIRAR NA FÁBRICA", cls: "bg-blue-100 text-blue-700" }
                : faturado
                ? { label: "FATURADO", cls: "bg-blue-100 text-blue-700" }
                : { label: "EM ROTA", cls: "bg-amber-100 text-amber-700" };

              return (
                <div key={p.id} className="bg-white rounded-2xl shadow-sm p-5">
                  <div className="flex items-center justify-between mb-4">
                    <p className="font-mono font-semibold text-muted-foreground text-sm">#{numero}</p>
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide ${statusBadge.cls}`}>
                      {statusBadge.label}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-slate-900 leading-tight mb-3">{p.cliente_nome}</h2>

                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-5">
                    <span className="truncate pr-2">{p.vendedor_nome}</span>
                    <span className="tabular-nums font-medium shrink-0">
                      {Number(p.cubagem_total ?? 0).toFixed(2)} m³
                    </span>
                  </div>

                  <div className="flex flex-col gap-3">
                    {/* Etapa 14 — Retirada na Fábrica */}
                    {liberadoFabrica && (
                      <>
                        <Button
                          onClick={() => handleBaixarArquivo(p.url_pedido_compra, p.id, "Pedido_Compra_Fabrica.pdf")}
                          disabled={!p.url_pedido_compra || isBaixando}
                          className="w-full py-4 h-auto rounded-xl text-base gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          {isBaixando ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                          {p.url_pedido_compra ? "Baixar Pedido de Compra (Fábrica)" : "Pedido de Compra indisponível"}
                        </Button>

                        <label className="flex items-center gap-3 p-4 rounded-xl bg-slate-100 cursor-pointer select-none">
                          <Checkbox
                            checked={ok}
                            onCheckedChange={(v) => setConferidos((s) => ({ ...s, [p.id]: !!v }))}
                            className="h-6 w-6"
                          />
                          <span className="font-medium text-sm">Conferi a carga retirada na fábrica</span>
                        </label>

                        <Button
                          onClick={() => handleColetadoFabrica(p)}
                          disabled={!ok || isEmbarcando}
                          className="w-full py-4 h-auto rounded-xl text-base gap-2 bg-amber-500 hover:bg-amber-600 text-white disabled:bg-slate-200 disabled:text-slate-400"
                        >
                          {isEmbarcando ? <Loader2 className="w-5 h-5 animate-spin" /> : <Truck className="w-5 h-5" />}
                          Caminhão Carregado na Fábrica
                        </Button>
                      </>
                    )}

                    {/* FATURADO — Coleta na fábrica + downloads dos 2 PDFs */}
                    {faturado && (
                      <>
                        <Button
                          onClick={() => handleBaixarArquivo(p.url_pedido_compra, p.id, "Pedido_Compra_Fabrica.pdf")}
                          disabled={!p.url_pedido_compra || isBaixando}
                          className="w-full py-4 h-auto rounded-xl text-base gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          {isBaixando ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                          {p.url_pedido_compra ? "Baixar Pedido de Compra (Fábrica)" : "Pedido de Compra indisponível"}
                        </Button>

                        <Button
                          onClick={() => handleBaixarArquivo(p.url_nota_fiscal, p.id, "Nota_Fiscal_Alper.pdf")}
                          disabled={!p.url_nota_fiscal || isBaixando}
                          className="w-full py-4 h-auto rounded-xl text-base gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          {isBaixando ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                          {p.url_nota_fiscal ? "Baixar Nota Fiscal (Cliente)" : "NF ainda não disponível"}
                        </Button>

                        <label className="flex items-center gap-3 p-4 rounded-xl bg-slate-100 cursor-pointer select-none">
                          <Checkbox
                            checked={ok}
                            onCheckedChange={(v) => setConferidos((s) => ({ ...s, [p.id]: !!v }))}
                            className="h-6 w-6"
                          />
                          <span className="font-medium text-sm">Conferi a carga retirada na fábrica</span>
                        </label>

                        <Button
                          onClick={() => handleEmRota(p)}
                          disabled={!ok || isEmbarcando}
                          className="w-full py-4 h-auto rounded-xl text-base gap-2 bg-amber-500 hover:bg-amber-600 text-white disabled:bg-slate-200 disabled:text-slate-400"
                        >
                          {isEmbarcando ? <Loader2 className="w-5 h-5 animate-spin" /> : <Truck className="w-5 h-5" />}
                          Coletei na Fábrica
                        </Button>
                      </>
                    )}

                    {emRota && (
                      <>
                        <Button
                          onClick={() => handleBaixarArquivo(p.url_nota_fiscal, p.id, "Nota_Fiscal_Alper.pdf")}
                          disabled={!p.url_nota_fiscal || isBaixando}
                          className="w-full py-4 h-auto rounded-xl text-base gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          {isBaixando ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                          Baixar Nota Fiscal (Cliente)
                        </Button>

                        <Button
                          onClick={() => setPedidoFinalizando(p)}
                          disabled={isEntregando}
                          className="w-full py-4 h-auto rounded-xl text-base gap-2 bg-green-600 hover:bg-green-700 text-white"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          Finalizar Entrega
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Dialog
        open={!!pedidoFinalizando}
        onOpenChange={(v) => {
          if (!v) {
            setPedidoFinalizando(null);
            setConfirmouEntrega(false);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="w-5 h-5" />
              Confirmar Entrega
            </DialogTitle>
            <DialogDescription className="pt-2 text-base text-foreground">
              Atenção: Tem certeza que deseja encerrar este pedido? Confirme que a mercadoria foi entregue corretamente ao cliente.
            </DialogDescription>
          </DialogHeader>

          {pedidoFinalizando && (
            <div className="rounded-xl bg-slate-100 p-4 text-sm">
              <p className="font-semibold text-slate-900">{pedidoFinalizando.cliente_nome}</p>
              <p className="text-muted-foreground">#{pedidoFinalizando.id.slice(0, 8).toUpperCase()} · {Number(pedidoFinalizando.cubagem_total ?? 0).toFixed(2)} m³</p>
            </div>
          )}

          <label className="flex items-center gap-3 p-4 rounded-xl bg-slate-100 cursor-pointer select-none">
            <Checkbox
              checked={confirmouEntrega}
              onCheckedChange={(v) => setConfirmouEntrega(!!v)}
              className="h-6 w-6"
            />
            <span className="font-medium text-sm">Li e confirmo a entrega</span>
          </label>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPedidoFinalizando(null);
                setConfirmouEntrega(false);
              }}
              disabled={pedidoFinalizando ? !!entregando[pedidoFinalizando.id] : false}
            >
              Cancelar
            </Button>
            <Button
              onClick={() => pedidoFinalizando && handleEntregar(pedidoFinalizando)}
              disabled={!confirmouEntrega || (pedidoFinalizando ? !!entregando[pedidoFinalizando.id] : false)}
              className="bg-green-600 hover:bg-green-700 text-white gap-2"
            >
              {pedidoFinalizando && entregando[pedidoFinalizando.id] ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Concluir a entrega
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PainelMotorista;
