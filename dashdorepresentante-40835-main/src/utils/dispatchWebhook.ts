import { supabase } from "@/integrations/supabase/client";

export type WebhookPayload =
  | {
      evento: "ETAPA1_ORCAMENTO_CRIADO";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone: string;
      cliente: string;
      cubagem_total: number;
    }
  | {
      evento: "ETAPA2_ORCAMENTO_PRECIFICADO";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone: string;
      cliente: string;
      novo_total: number;
    }
  | {
      evento: "ETAPA3_VENDA_APROVADA";
      pedido_id: string;
      vendedor: string;
      vendedor_telefone: string;
      cliente: string;
      valor_total: number;
      tabela: string;
    }
  | {
      evento: "ETAPA4_LOGISTICA_PREVISAO_DEFINIDA";
      pedido_id: string;
      cliente: string;
      vendedor: string;
      vendedor_telefone: string;
      data_previsao: string;
      observacao: string;
    }
  | {
      evento: "ETAPA5_MOTORISTA_COLETOU_FABRICA";
      pedido_id: string;
      cliente: string;
      vendedor: string;
      vendedor_telefone: string;
      cubagem_total: number;
    }
  | {
      evento: "ETAPA6_MOTORISTA_ENTREGOU_CLIENTE";
      pedido_id: string;
      cliente: string;
      vendedor: string;
      vendedor_telefone: string;
      cubagem_total: number;
    }
  | {
      evento: "ETAPA4_FATURAMENTO_NOTA_EMITIDA";
      pedido_id: string;
      cliente: string;
      vendedor: string;
      url_nota_fiscal: string;
    }
  | {
      evento: "ETAPA4_COMPRAS_PEDIDO_LIBERADO";
      pedido_id: string;
      cliente: string;
      vendedor: string;
      url_pedido_compra: string;
    };

/**
 * Dispara o webhook externo (n8n) de forma fire-and-forget.
 * Retorna `void` — NUNCA aguarde no call-site.
 * A edge function responde 200 imediatamente; o POST para o n8n roda em background.
 */
export const dispatchWebhook = (payload: WebhookPayload): void => {
  supabase.functions
    .invoke("dispatch-webhook", { body: payload })
    .then(({ error }) => {
      if (error) {
        console.warn("[dispatchWebhook] erro ao invocar edge function:", error);
      }
    })
    .catch((err) => {
      console.warn("[dispatchWebhook] exceção ao invocar edge function:", err);
    });
};
