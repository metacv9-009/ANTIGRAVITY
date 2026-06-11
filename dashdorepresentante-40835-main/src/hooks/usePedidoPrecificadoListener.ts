import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Beep curto em base64 (MP3 ~0.3s) — funciona offline e em PWA sem precisar de asset
const BEEP_DATA_URL =
  "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAACAAACgAB1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1//////////////////////////////////////////////////////////////////8AAAA5TEFNRTMuMTAwAc0AAAAAAAAAABRgJAUHQQAB4AAAAoAUUNkMAAAAAAD/+5DEAAAH8AOcVAAAJOQAswqAAAQAAAGkAAA";

const playBeep = () => {
  try {
    const audio = new Audio(BEEP_DATA_URL);
    audio.volume = 0.6;
    audio.play().catch(() => {
      /* autoplay bloqueado — silencioso */
    });
  } catch {
    /* sem suporte a Audio */
  }
};

/**
 * Escuta atualizações em tempo real na tabela pedidos_nuvem do vendedor logado.
 * Quando o status muda para PRECIFICADO, dispara toast + bip sonoro.
 */
export const usePedidoPrecificadoListener = (
  vendedorNome: string | null,
  onUpdate?: () => void
) => {
  const lastNotifiedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!vendedorNome) return;

    const channel = supabase
      .channel(`pedidos-precificado-${vendedorNome}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pedidos_nuvem",
          filter: `vendedor_nome=eq.${vendedorNome}`,
        },
        async (payload) => {
          const novo = payload.new as any;
          const antigo = payload.old as any;

          if (
            novo?.status_transacao === "PRECIFICADO" &&
            antigo?.status_transacao !== "PRECIFICADO" &&
            !lastNotifiedRef.current.has(novo.id)
          ) {
            lastNotifiedRef.current.add(novo.id);

            // Busca nome do cliente
            let clienteNome = "—";
            if (novo.cliente_id) {
              const { data: cli } = await supabase
                .from("clientes_nuvem")
                .select("razao_social, nome_fantasia")
                .eq("id", novo.cliente_id)
                .maybeSingle();
              if (cli) clienteNome = cli.nome_fantasia || cli.razao_social;
            }

            playBeep();
            toast.success(
              `🔔 Orçamento Atualizado: O Compras atualizou os preços do pedido do cliente ${clienteNome}.`,
              { duration: 12000 }
            );

            onUpdate?.();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [vendedorNome, onUpdate]);
};
