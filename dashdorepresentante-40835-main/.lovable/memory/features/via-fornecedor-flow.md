---
name: Via Fornecedor Flow (Funil Paralelo)
description: Fluxo de pedidos com Etapa 4 paralela — Compras/Faturamento/Logística simultâneos
type: feature
---

Funil completo:
1. Representante monta pedido → `status_transacao=AGUARDANDO_PRECO`.
2. Compras precifica → `PRECIFICADO`. Webhook `ORCAMENTO_APROVADO`.
3. Representante aprova com cliente → `status_transacao=AGUARDANDO_FECHAMENTO_CARGA` (pedido reservado na carreta, **SEM** flags PENDENTE — Etapa 4 ainda travada).
4. **Trava de sincronização** — vendedor só libera Etapa 4 quando a carreta Constellation atinge cubagem entre `MIN_CUB=54.00` e `MAX_CUB=55.50` (e respeitando regra de 4 clientes/região). Botão "Sincronizar Carreta" no modal do caminhão dispara `handleLiberarCarreta` em ViaFornecedor.tsx → seta `status_transacao=VENDA_APROVADA` + `status_compras=PENDENTE` + `status_logistica=PENDENTE` + `status_faturamento=PENDENTE` em todos pedidos `AGUARDANDO_FECHAMENTO_CARGA` do vendedor + webhook `VENDA_FECHADA` por pedido.
5. **Paralelo (Etapa 4)** — três painéis recebem juntos:
   - Compras (LiberarColeta.tsx): dá entrada + sobe PDF Pedido de Compra → `status_compras='LIBERADO'`.
   - Faturamento (PedidoFaturamentoDialog): sobe NF → `status_faturamento='FATURADO'`.
   - Logística (PedidoLogisticaDialog): informa previsão → `status_logistica='PROGRAMADO'`.
6. Trigger `auto_finalize_pedido` seta `status_transacao='FATURADO'` quando os 3 concluem → motorista vê pedido com PDF Compra + NF.
7. Motorista: FATURADO → EM_ROTA → ENTREGUE.

Status legados (AGUARDANDO_FECHAMENTO_CARGA, PROGRAMADO_LOGISTICA, LIBERADO_COLETA) foram migrados — não geram novos pedidos.

InboxLogistica modos:
- VENDA_APROVADA → filtra `status_logistica='PENDENTE'`
- PROGRAMADO_LOGISTICA → `status_logistica='PROGRAMADO' AND status_compras<>'LIBERADO'`
- LIBERADO_COLETA → `status_compras='LIBERADO' AND status_logistica='PROGRAMADO'`
- MERCADORIA_COLETADA → `status_logistica='COLETADO'`

PDF do orçamento liberado quando status IN (PRECIFICADO, VENDA_APROVADA).
