import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Package, AlertTriangle, Check, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { toast } from "sonner";

interface ProdutoLinha {
  id: string;
  codigo: string;
  descricao: string;
  custo_atual: number;
  atualizado_em: string | null;
}

type Status = "idle" | "saving" | "saved" | "error";

const formatBRL = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

const GestaoCustosManual = () => {
  const [produtos, setProdutos] = useState<ProdutoLinha[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const inputsRef = useRef<Record<number, HTMLInputElement | null>>({});

  const carregar = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("produtos_nuvem")
      .select("id,codigo,descricao,custo_atual,atualizado_em")
      .order("descricao");
    if (error) toast.error(error.message);
    else setProdutos((data ?? []) as any);
    setLoading(false);
  };

  useRealtimeRefresh({
    channelName: "gestao-custos-manual",
    tables: ["produtos_nuvem"],
    onRefresh: carregar,
    intervalMs: 20_000,
  });

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.toLowerCase().trim()), 200);
    return () => clearTimeout(t);
  }, [search]);

  const filtered = useMemo(() => {
    if (!debounced) return produtos;
    return produtos.filter(p =>
      p.codigo.toLowerCase().includes(debounced) || p.descricao.toLowerCase().includes(debounced)
    );
  }, [produtos, debounced]);

  const totalSemCusto = useMemo(() => produtos.filter(p => Number(p.custo_atual) <= 0).length, [produtos]);

  const salvar = async (p: ProdutoLinha, raw: string) => {
    const novo = Number(String(raw).replace(",", "."));
    if (Number.isNaN(novo) || novo < 0) {
      setStatus(s => ({ ...s, [p.id]: "error" }));
      toast.error("Custo inválido");
      return;
    }
    if (Number(p.custo_atual) === novo) {
      setStatus(s => ({ ...s, [p.id]: "idle" }));
      return;
    }
    setStatus(s => ({ ...s, [p.id]: "saving" }));
    const { data, error } = await supabase
      .from("produtos_nuvem")
      .update({ custo_atual: novo })
      .eq("id", p.id)
      .select("atualizado_em")
      .single();
    if (error) {
      setStatus(s => ({ ...s, [p.id]: "error" }));
      toast.error("Erro ao salvar: " + error.message);
      return;
    }
    setProdutos(list => list.map(x => x.id === p.id ? { ...x, custo_atual: novo, atualizado_em: data?.atualizado_em ?? new Date().toISOString() } : x));
    setDrafts(d => { const c = { ...d }; delete c[p.id]; return c; });
    setStatus(s => ({ ...s, [p.id]: "saved" }));
    setTimeout(() => setStatus(s => ({ ...s, [p.id]: "idle" })), 1500);
  };

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>, idx: number) => {
    if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) {
      // onBlur fará o save; movemos o foco para a próxima linha
      const next = inputsRef.current[idx + 1];
      if (next) {
        e.preventDefault();
        (e.currentTarget as HTMLInputElement).blur();
        next.focus();
        next.select();
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-primary/15"><Package className="w-5 h-5 text-primary" /></div>
            <p className="text-sm font-medium text-muted-foreground">Produtos Cadastrados</p>
          </div>
          <p className="text-2xl font-bold">{produtos.length.toLocaleString("pt-BR")}</p>
        </Card>
        <Card className="p-6 bg-gradient-to-br from-destructive/10 to-destructive/5 border-destructive/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-destructive/15"><AlertTriangle className="w-5 h-5 text-destructive" /></div>
            <p className="text-sm font-medium text-muted-foreground">Sem Custo Cadastrado</p>
          </div>
          <p className="text-2xl font-bold">{totalSemCusto.toLocaleString("pt-BR")}</p>
        </Card>
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-bold">Edição Inline de Custos</h3>
          <p className="text-xs text-muted-foreground">Edite e pressione <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px]">Tab</kbd> ou <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px]">Enter</kbd> para salvar e avançar.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar por código ou descrição..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>

        <div className="border rounded-lg overflow-hidden">
          <div className="grid grid-cols-[110px_1fr_180px_170px_40px] bg-muted/60 text-xs font-semibold uppercase tracking-wide px-3 py-2 sticky top-0 z-10">
            <div>Código</div>
            <div>Descrição</div>
            <div className="text-right pr-3">Custo Atual (R$)</div>
            <div>Atualizado em</div>
            <div></div>
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {loading ? (
              <div className="py-12 text-center text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground text-sm">Nenhum produto encontrado.</div>
            ) : filtered.map((p, idx) => {
              const st = status[p.id] ?? "idle";
              const semCusto = Number(p.custo_atual) <= 0;
              const draft = drafts[p.id] ?? String(p.custo_atual);
              return (
                <div
                  key={p.id}
                  className={`grid grid-cols-[110px_1fr_180px_170px_40px] items-center px-3 py-2 border-t text-sm transition-colors ${semCusto ? "bg-amber-500/5" : ""}`}
                >
                  <div className="font-mono text-xs">{p.codigo}</div>
                  <div className="truncate pr-3" title={p.descricao}>{p.descricao}</div>
                  <div className="pr-3">
                    <Input
                      ref={el => { inputsRef.current[idx] = el; }}
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={draft}
                      onChange={e => setDrafts(d => ({ ...d, [p.id]: e.target.value }))}
                      onFocus={e => e.currentTarget.select()}
                      onBlur={e => salvar(p, e.target.value)}
                      onKeyDown={e => handleKey(e, idx)}
                      className={`h-8 text-right tabular-nums ${semCusto ? "border-amber-500/60" : ""}`}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">{formatDate(p.atualizado_em)}</div>
                  <div className="flex justify-center">
                    {st === "saving" && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
                    {st === "saved" && <Check className="w-4 h-4 text-green-600" />}
                    {st === "error" && <X className="w-4 h-4 text-destructive" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Mostrando <strong>{filtered.length}</strong> de <strong>{produtos.length}</strong> produtos.
          {totalSemCusto > 0 && <> · <span className="text-amber-600">{totalSemCusto} sem custo</span></>}
        </p>
      </Card>
    </div>
  );
};

export default GestaoCustosManual;
