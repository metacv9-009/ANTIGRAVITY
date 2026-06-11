import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Sector = "logistica" | "compras" | "faturamento";

export interface PendingCounts {
  // logistica
  aguardando: number;
  programados: number;
  liberados: number;
  // compras
  comprasAguardando: number;
  comprasLiberar: number;
  // faturamento
  faturamentoFila: number;
}

const ZERO: PendingCounts = {
  aguardando: 0,
  programados: 0,
  liberados: 0,
  comprasAguardando: 0,
  comprasLiberar: 0,
  faturamentoFila: 0,
};

export function usePendingCounts(sector: Sector): PendingCounts {
  const [counts, setCounts] = useState<PendingCounts>(ZERO);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const q = (col: string, val: string, extra?: { col: string; op: "eq" | "neq"; val: string }) => {
        let b: any = supabase.from("pedidos_nuvem").select("*", { count: "exact", head: true });
        b = b.eq(col, val);
        if (extra) b = extra.op === "eq" ? b.eq(extra.col, extra.val) : b.neq(extra.col, extra.val);
        return b as Promise<{ count: number | null }>;
      };

      if (sector === "logistica") {
        const [a, p, l] = await Promise.all([
          q("status_logistica", "PENDENTE"),
          q("status_logistica", "PROGRAMADO", { col: "status_compras", op: "neq", val: "LIBERADO" }),
          q("status_logistica", "PROGRAMADO", { col: "status_compras", op: "eq", val: "LIBERADO" }),
        ]);
        if (!cancelled) setCounts({ ...ZERO, aguardando: a.count ?? 0, programados: p.count ?? 0, liberados: l.count ?? 0 });
      } else if (sector === "compras") {
        const [a, l] = await Promise.all([
          q("status_transacao", "AGUARDANDO_PRECO"),
          q("status_compras", "PENDENTE"),
        ]);
        if (!cancelled) setCounts({ ...ZERO, comprasAguardando: a.count ?? 0, comprasLiberar: l.count ?? 0 });
      } else {
        const f = await q("status_faturamento", "PENDENTE");
        if (!cancelled) setCounts({ ...ZERO, faturamentoFila: f.count ?? 0 });
      }
    };

    load();
    const ch = supabase
      .channel(`pending-counts-${sector}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos_nuvem" }, () => load())
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, [sector]);

  return counts;
}
