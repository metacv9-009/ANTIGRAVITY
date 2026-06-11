## Badges de notificação nas abas dos painéis

Adicionar contadores (badges) ao lado do nome de cada aba dos painéis operacionais, mostrando quantos itens estão pendentes / não revisados, semelhante ao número "4" que já aparece no título "Aguardando Programação".

### Painéis e abas que receberão badge

**Painel de Logística** (`src/pages/PainelLogistica.tsx`)
- Aguardando Programação → pedidos com `status_logistica = 'PENDENTE'`
- Programados → `status_logistica = 'PROGRAMADO'` e `status_compras != 'LIBERADO'`
- Liberados p/ Coleta → `status_compras = 'LIBERADO'` e `status_logistica = 'PROGRAMADO'`
- Coletados → opcional (histórico, sem badge)

**Painel de Compras** (`src/pages/PainelCompras.tsx`)
- Solicitações (Inbox) → pedidos aguardando precificação (`status_compras = 'AGUARDANDO_PRECO'`)
- Dar Entrada e Liberar Coleta → pedidos prontos para liberar coleta
- Avisos → avisos novos não lidos (se aplicável)

**Painel de Faturamento** (`src/pages/PainelFaturamento.tsx`)
- Fila de Faturamento → pedidos aguardando faturar

**Painel da Diretoria / Via Fornecedor** → apenas se houver abas com itens pendentes equivalentes (revisar e adicionar onde fizer sentido).

### Como funciona

1. Criar um hook `usePendingCounts(sector)` em `src/hooks/usePendingCounts.ts` que:
   - Faz uma única query por contador (`select count` head:true) ao montar.
   - Assina realtime em `pedidos_nuvem` / `avisos_equipe` e atualiza os números automaticamente.
   - Retorna um objeto tipado, ex.: `{ aguardando, programados, liberados }`.

2. Criar um componente reutilizável `TabBadge` (ou usar `<Badge>` existente) renderizado dentro de cada `<TabsTrigger>`:
   - Mostra o número apenas quando `> 0`.
   - Estilo: pequeno círculo vermelho com texto branco no canto superior direito do ícone/label.
   - Pulsa suavemente (animate-pulse) quando há itens novos para chamar atenção.

3. Cada painel consome o hook e injeta o badge no respectivo `TabsTrigger`.

### Detalhes técnicos

- Usar `supabase.from('pedidos_nuvem').select('*', { count: 'exact', head: true }).eq(...)` para contagens leves.
- Realtime via `supabase.channel(...).on('postgres_changes', ...)` — recarregar contagens a cada evento (debounced).
- O badge é puramente visual; o usuário ainda precisa clicar na aba para ver os itens. Ao abrir a aba, o número permanece (representa o backlog, não "não lidos por sessão") — mais simples e consistente com o que já existe na imagem.

Sem alterações de banco de dados, sem mudança de regras de negócio — somente UI e leitura.
