// Engenharia de precificação dinâmica.
// Preço Base = custo_atual * (1 + markup/100)  (markup é inteiro: 150 → ×2.5)
// Preço Final da Tabela = base * (1 + modificador)

export interface TabelaModifier {
  nome: string;
  label: string;
  mod: number;
}

// Regra de negócio: o vendedor só pode utilizar as Tabelas 1, 3 e 5
// (corresponde à 1ª, 3ª e 5ª posições da lista histórica de modificadores).
// As demais ficam ocultas conforme orientação da gerência.
// Os `nome` antigos (tabela_22/18/14) são mantidos para preservar o histórico em itens_pedido_nuvem.nome_tabela.
export const TABELA_MODIFIERS: TabelaModifier[] = [
  { nome: "tabela_22", label: "Tabela 1", mod:  0.08 },
  { nome: "tabela_18", label: "Tabela 3", mod: -0.08 },
  { nome: "tabela_14", label: "Tabela 5", mod: -0.23 },
];

export const calcPrecoBase = (custoAtual: number, markup: number): number =>
  Number((Number(custoAtual || 0) * (1 + Number(markup || 0) / 100)).toFixed(2));

export const calcPrecoTabela = (precoBase: number, modificador: number): number =>
  Number((Number(precoBase || 0) * (1 + Number(modificador || 0))).toFixed(2));

export const getModifierByNome = (nome: string): TabelaModifier | undefined =>
  TABELA_MODIFIERS.find(t => t.nome === nome);
