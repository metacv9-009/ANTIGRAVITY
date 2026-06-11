import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";

export const useUltimaAtualizacaoCustos = () => {
  const [ultima, setUltima] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const fetchUltima = async () => {
    const { data } = await supabase
      .from("produtos_nuvem")
      .select("atualizado_em")
      .not("atualizado_em", "is", null)
      .order("atualizado_em", { ascending: false })
      .limit(1)
      .maybeSingle();
    setUltima(data?.atualizado_em ?? null);
    setReady(true);
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const { data } = await supabase
        .from("produtos_nuvem")
        .select("atualizado_em")
        .not("atualizado_em", "is", null)
        .order("atualizado_em", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (mounted) {
        setUltima(data?.atualizado_em ?? null);
        setReady(true);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  useRealtimeRefresh({
    channelName: "ultima-atualizacao-custos",
    tables: ["produtos_nuvem"],
    onRefresh: fetchUltima,
    intervalMs: 20_000,
    enabled: ready,
  });

  return ultima;
};
