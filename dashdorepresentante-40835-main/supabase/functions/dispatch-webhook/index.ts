// Edge Function: dispatch-webhook
// Dispara webhook externo (n8n) de forma assíncrona para eventos críticos do pedido.
// Responde 200 imediatamente; o POST para o n8n roda em background via EdgeRuntime.waitUntil.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Payload =
  | {
      evento: "ETAPA1_ORCAMENTO_CRIADO";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone?: string;
      cliente: string;
      cubagem_total: number;
    }
  | {
      evento: "ETAPA2_ORCAMENTO_PRECIFICADO";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone?: string;
      cliente: string;
      novo_total: number;
    }
  | {
      evento: "ETAPA3_VENDA_APROVADA";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone?: string;
      cliente: string;
      valor_total: number;
      tabela: string;
    }
  | {
      evento: "ETAPA4_LOGISTICA_PREVISAO_DEFINIDA";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone?: string;
      cliente: string;
      data_previsao: string;
      observacao: string;
    }
  | {
      evento: "ETAPA4_COMPRAS_PEDIDO_LIBERADO";
      pedido_id: string;
      vendedor: string;
      cliente: string;
      url_pedido_compra: string;
    }
  | {
      evento: "ETAPA4_FATURAMENTO_NOTA_EMITIDA";
      pedido_id: string;
      vendedor: string;
      cliente: string;
      url_nota_fiscal: string;
    }
  | {
      evento: "ETAPA5_MOTORISTA_COLETOU_FABRICA";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone?: string;
      cliente: string;
      cubagem_total: number;
    }
  | {
      evento: "ETAPA6_MOTORISTA_ENTREGOU_CLIENTE";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone?: string;
      cliente: string;
      cubagem_total: number;
    };

const isValidPayload = (p: any): p is Payload => {
  if (!p || typeof p !== "object") return false;
  if (!p.pedido_id || !p.vendedor || !p.cliente) return false;
  if (p.vendedor_telefone !== undefined && typeof p.vendedor_telefone !== "string") return false;
  switch (p.evento) {
    case "ETAPA1_ORCAMENTO_CRIADO": return typeof p.cubagem_total === "number";
    case "ETAPA2_ORCAMENTO_PRECIFICADO": return typeof p.novo_total === "number";
    case "ETAPA3_VENDA_APROVADA": return typeof p.valor_total === "number" && typeof p.tabela === "string";
    case "ETAPA4_LOGISTICA_PREVISAO_DEFINIDA": return typeof p.data_previsao === "string" && typeof p.observacao === "string";
    case "ETAPA4_COMPRAS_PEDIDO_LIBERADO": return typeof p.url_pedido_compra === "string";
    case "ETAPA4_FATURAMENTO_NOTA_EMITIDA": return typeof p.url_nota_fiscal === "string";
    case "ETAPA5_MOTORISTA_COLETOU_FABRICA": return typeof p.cubagem_total === "number";
    case "ETAPA6_MOTORISTA_ENTREGOU_CLIENTE": return typeof p.cubagem_total === "number";
    default: return false;
  }
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => null);

    if (!isValidPayload(body)) {
      return new Response(
        JSON.stringify({ ok: false, error: "Payload inválido" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const webhookUrl = Deno.env.get("N8N_WEBHOOK_URL");

    if (!webhookUrl || webhookUrl.trim() === "") {
      console.log(
        `[dispatch-webhook] N8N_WEBHOOK_URL não configurada — evento ignorado: ${body.evento} pedido=${body.pedido_id}`,
      );
      return new Response(
        JSON.stringify({ ok: true, skipped: true, reason: "webhook_url_not_configured" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const fireAndForget = fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(async (res) => {
        const txt = await res.text().catch(() => "");
        console.log(
          `[dispatch-webhook] n8n ${res.status} :: evento=${body.evento} pedido=${body.pedido_id} :: ${txt.slice(0, 200)}`,
        );
      })
      .catch((err) => {
        console.error(
          `[dispatch-webhook] Falha n8n :: evento=${body.evento} pedido=${body.pedido_id} ::`,
          err,
        );
      });

    // @ts-ignore - EdgeRuntime existe no Supabase Edge Runtime
    if (typeof EdgeRuntime !== "undefined" && EdgeRuntime?.waitUntil) {
      // @ts-ignore
      EdgeRuntime.waitUntil(fireAndForget);
    }

    return new Response(
      JSON.stringify({ ok: true, evento: body.evento, pedido_id: body.pedido_id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("[dispatch-webhook] Erro inesperado:", err);
    return new Response(
      JSON.stringify({ ok: false, error: "internal_error" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
