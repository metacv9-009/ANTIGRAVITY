import { supabase } from "@/integrations/supabase/client";

export interface Achievement {
  id: string;
  vendedor_nome: string;
  mes_ano: string;
  semana_numero: number;
  bateu_meta: boolean;
  faturamento_snapshot: number;
  meta_acumulada_snapshot: number;
  created_at: string;
}

/**
 * Busca todas as conquistas de um mês específico
 */
export const fetchAchievements = async (mesAno: string): Promise<Achievement[]> => {
  const { data, error } = await supabase
    .from("weekly_achievements")
    .select("*")
    .eq("mes_ano", mesAno);

  if (error) {
    console.error("Erro ao buscar achievements:", error);
    throw error;
  }
  return (data || []) as Achievement[];
};

/**
 * Busca conquistas de um vendedor específico no mês
 */
export const getVendedorAchievements = async (
  vendedorNome: string,
  mesAno: string
): Promise<Achievement[]> => {
  const { data, error } = await supabase
    .from("weekly_achievements")
    .select("*")
    .eq("vendedor_nome", vendedorNome)
    .eq("mes_ano", mesAno);

  if (error) {
    console.error("Erro ao buscar achievements do vendedor:", error);
    throw error;
  }
  return (data || []) as Achievement[];
};

/**
 * Apura resultados de uma semana: insere/atualiza em lote
 */
export const apurarSemana = async (
  semanaNumero: number,
  mesAno: string,
  vendedores: { nome: string; faturamento: number; metaAcumulada: number }[]
): Promise<{ total: number; bateram: number }> => {
  const records = vendedores.map((v) => ({
    vendedor_nome: v.nome,
    mes_ano: mesAno,
    semana_numero: semanaNumero,
    bateu_meta: v.faturamento >= v.metaAcumulada,
    faturamento_snapshot: v.faturamento,
    meta_acumulada_snapshot: v.metaAcumulada,
  }));

  const { error } = await supabase
    .from("weekly_achievements")
    .upsert(records, { onConflict: "vendedor_nome,mes_ano,semana_numero" });

  if (error) {
    console.error("Erro ao apurar semana:", error);
    throw error;
  }

  const bateram = records.filter((r) => r.bateu_meta).length;
  return { total: records.length, bateram };
};

/**
 * Verifica se uma semana já foi apurada (tem registros no banco)
 */
export const isWeekAppraised = async (
  semanaNumero: number,
  mesAno: string
): Promise<boolean> => {
  const { count, error } = await supabase
    .from("weekly_achievements")
    .select("*", { count: "exact", head: true })
    .eq("semana_numero", semanaNumero)
    .eq("mes_ano", mesAno);

  if (error) {
    console.error("Erro ao verificar apuração:", error);
    return false;
  }
  return (count || 0) > 0;
};
