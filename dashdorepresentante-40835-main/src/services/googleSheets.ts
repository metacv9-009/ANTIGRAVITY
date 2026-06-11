import Papa from "papaparse";
import { UserMetrics, MonthlyData } from "@/data/mockData";

const CD_URLS = {
  pg: "https://docs.google.com/spreadsheets/d/1YfaYzf7qY8Tc8LmBeqy2DbCUuTtVwA-pus0bLa_hmw4/export?format=csv"
};

interface SheetRow {
  NOME: string;
  Faturamento: string;
  "Positivação": string;
  Margem: string;
  Mix: string;
  "Comissão": string;
  "Horário de Corte": string;
  "Gordura Acumulada": string;
  "Premiação": string;
  "Bonificação": string;
  Meta_Faturamento_Geral: string;
  "Meta_Positivação": string;
  Meta_Margem: string;
  Meta_Mix: string;
  Meta_diaria?: string;
  realizado_desafio_diario?: string;
  Meta_desafio_diario?: string;
  Mensagem?: string;
  "Fatu_1ºsemana"?: string;
  "Fatu_2ºsemana"?: string;
  "Fatu_3ºsemana"?: string;
  "Fatu_4ºsemana"?: string;
  "Fatu_5ºsemana"?: string;
  "Realizado_1semana"?: string;
  "Realizado_2semana"?: string;
  "Realizado_3semana"?: string;
  "Realizado_4semana"?: string;
  "Realizado_5semana"?: string;
  // 12 colunas mensais (X até AI) - cabeçalhos exatos da planilha
  "fev./2025"?: string;
  "Mar/2025"?: string;
  "Abr/2025"?: string;
  "Mai/2025"?: string;
  "Jun/2025"?: string;
  "Jul/2025"?: string;
  "Ago/2025"?: string;
  "Set/2025"?: string;
  "Out/2025"?: string;
  "Nov/2025"?: string;
  "Dez/2025"?: string;
  "Jan/2026"?: string;
}

export const MONTHLY_COLUMNS: { key: keyof SheetRow; label: string }[] = [
  { key: "fev./2025", label: "Fev/25" },
  { key: "Mar/2025", label: "Mar/25" },
  { key: "Abr/2025", label: "Abr/25" },
  { key: "Mai/2025", label: "Mai/25" },
  { key: "Jun/2025", label: "Jun/25" },
  { key: "Jul/2025", label: "Jul/25" },
  { key: "Ago/2025", label: "Ago/25" },
  { key: "Set/2025", label: "Set/25" },
  { key: "Out/2025", label: "Out/25" },
  { key: "Nov/2025", label: "Nov/25" },
  { key: "Dez/2025", label: "Dez/25" },
  { key: "Jan/2026", label: "Jan/26" },
];

export const parseMonetary = (value?: string): number => {
  if (!value) return 0;
  const cleanedValue = value.replace(/[R$%\s]/g, "").trim();

  if (!cleanedValue) return 0;

  const lastCommaIndex = cleanedValue.lastIndexOf(",");
  const lastDotIndex = cleanedValue.lastIndexOf(".");

  if (lastCommaIndex > lastDotIndex) {
    return parseFloat(cleanedValue.replace(/\./g, "").replace(",", ".")) || 0;
  }

  if (lastDotIndex > lastCommaIndex) {
    return parseFloat(cleanedValue.replace(/,/g, "")) || 0;
  }

  return parseFloat(cleanedValue.replace(/[^0-9-]/g, "")) || 0;
};

const parseHistoricoMensal = (row: SheetRow, metaFaturamento: number): MonthlyData[] => {
  return MONTHLY_COLUMNS
    .map(col => ({
      mes: col.label,
      valor: parseMonetary(row[col.key] as string),
      meta: metaFaturamento,
    }))
    .filter(d => d.valor > 0);
};

const parseUserRow = (userRow: SheetRow): UserMetrics => {
  const metaFaturamento = parseMonetary(userRow.Meta_Faturamento_Geral);
  const metaDiaria = userRow.Meta_diaria
    ? parseMonetary(userRow.Meta_diaria)
    : metaFaturamento / 23;

  return {
    nome: userRow.NOME,
    faturamento: parseMonetary(userRow.Faturamento),
    positivacao: parseFloat(userRow["Positivação"]?.replace(/[^0-9.-]/g, "") || "0"),
    margem: parseMonetary(userRow.Margem),
    mix: parseFloat(userRow.Mix?.replace(/[^0-9.-]/g, "") || "0"),
    comissao: parseMonetary(userRow["Comissão"]),
    horario_corte: parseMonetary(userRow["Horário de Corte"]),
    
    bonificacao: parseMonetary(userRow["Premiação"]),
    bonificacao_extra: parseMonetary(userRow["Bonificação"]),
    meta_faturamento: metaFaturamento,
    meta_positivacao: parseFloat(userRow["Meta_Positivação"]?.replace(/[^0-9.-]/g, "") || "0"),
    meta_margem: parseMonetary(userRow.Meta_Margem),
    meta_mix: parseFloat(userRow.Meta_Mix?.replace(/[^0-9.-]/g, "") || "0"),
    meta_diaria: metaDiaria,
    realizado_desafio_diario: parseMonetary(userRow.realizado_desafio_diario),
    meta_desafio_diario: parseMonetary(userRow.Meta_desafio_diario),
    mensagem: userRow.Mensagem?.trim() || undefined,
    historicoMensal: parseHistoricoMensal(userRow, metaFaturamento),
    meta_semana1: parseMonetary(userRow["Fatu_1ºsemana"]),
    meta_semana2: parseMonetary(userRow["Fatu_2ºsemana"]),
    meta_semana3: parseMonetary(userRow["Fatu_3ºsemana"]),
    meta_semana4: parseMonetary(userRow["Fatu_4ºsemana"]),
    meta_semana5: parseMonetary(userRow["Fatu_5ºsemana"]),
    realizado_semana1: parseMonetary(userRow["Realizado_1semana"]),
    realizado_semana2: parseMonetary(userRow["Realizado_2semana"]),
    realizado_semana3: parseMonetary(userRow["Realizado_3semana"]),
    realizado_semana4: parseMonetary(userRow["Realizado_4semana"]),
    realizado_semana5: parseMonetary(userRow["Realizado_5semana"]),
  };
};

const fetchSheetData = async (cd: "pg"): Promise<SheetRow[]> => {
  const response = await fetch(CD_URLS[cd]);
  if (!response.ok) throw new Error("Erro ao buscar dados da planilha");
  const csvText = await response.text();

  return new Promise((resolve, reject) => {
    Papa.parse<SheetRow>(csvText, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => resolve(results.data),
      error: (error) => reject(error),
    });
  });
};

// Interface para dados globais mensais
export interface GlobalMonthlyData {
  data: MonthlyData[];
}

// Função para buscar totais mensais agregados (soma de todos os vendedores)
export const fetchGlobalMonthlyRevenue = async (cd: "pg"): Promise<GlobalMonthlyData> => {
  try {
    const rows = await fetchSheetData(cd);
    const validRows = rows.filter(r => r.NOME?.trim());

    const data = MONTHLY_COLUMNS
      .map(col => ({
        mes: col.label,
        valor: validRows.reduce((sum, row) => sum + parseMonetary(row[col.key] as string), 0),
        meta: 9217000,
      }))
      .filter(d => d.valor > 0);

    return { data };
  } catch (error) {
    console.error("Erro ao buscar dados mensais globais:", error);
    throw error;
  }
};

// Função para buscar métricas de um usuário específico
export const fetchUserMetrics = async (userName: string, cd: "pg"): Promise<UserMetrics | null> => {
  try {
    const rows = await fetchSheetData(cd);
    const userRow = rows.find(row => row.NOME?.trim() === userName.trim());
    if (!userRow) return null;
    return parseUserRow(userRow);
  } catch (error) {
    console.error("Erro ao buscar métricas:", error);
    throw error;
  }
};

// Função para buscar TODOS os dados (Master Dashboard)
export const fetchAllMetrics = async (cd: "pg"): Promise<UserMetrics[]> => {
  try {
    const rows = await fetchSheetData(cd);
    return rows
      .filter(r => r.NOME?.trim())
      .map(parseUserRow);
  } catch (error) {
    console.error("Erro ao buscar todas as métricas:", error);
    throw error;
  }
};

// Interface e função para Estoque Online
export interface StockItem {
  codigo: string;
  descricao: string;
  estoque: number;
}

export const fetchStockData = async (cd: "pg"): Promise<StockItem[]> => {
  try {
    const rows = await fetchSheetData(cd);
    return rows
      .filter(r => {
        const codigo = (r as any).CODIGO?.trim();
        const estoque = parseInt(((r as any).ESTOQUE || "0").replace(/[^0-9]/g, ""), 10);
        return codigo && estoque > 0;
      })
      .map(r => ({
        codigo: ((r as any).CODIGO || "").trim(),
        descricao: ((r as any)["DESCRIÇÃO"] || (r as any).DESCRICAO || "").trim(),
        estoque: parseInt(((r as any).ESTOQUE || "0").replace(/[^0-9]/g, ""), 10),
      }));
  } catch (error) {
    console.error("Erro ao buscar estoque:", error);
    throw error;
  }
};

// Interface para dados de resumo (linha de totais da planilha)
export interface SummaryData {
  faturamentoTotal: number;
  totalPositivacao: number;
  margemMedia: number;
  totalMix: number;
}

// Função para buscar a linha de totais da planilha (linha 75)
export const fetchSummaryRow = async (cd: "pg"): Promise<SummaryData> => {
  const rows = await fetchSheetData(cd);
  const summaryRow = rows.find(r => !r.NOME?.trim() && r.Faturamento?.trim());

  return {
    faturamentoTotal: parseMonetary(summaryRow?.Faturamento),
    totalPositivacao: parseFloat(summaryRow?.["Positivação"]?.replace(/\./g, "").replace(/[^0-9]/g, "") || "0"),
    margemMedia: parseMonetary(summaryRow?.Margem),
    totalMix: parseFloat(summaryRow?.Mix?.replace(/\./g, "").replace(/[^0-9]/g, "") || "0"),
  };
};

// Função para buscar métricas de equipe
export const fetchTeamMetrics = async (
  teamMembers: string[],
  cd: "pg"
): Promise<UserMetrics[]> => {
  try {
    const rows = await fetchSheetData(cd);
    const teamMetrics: UserMetrics[] = [];

    for (const memberName of teamMembers) {
      const userRow = rows.find(row => row.NOME?.trim() === memberName.trim());
      if (userRow) {
        teamMetrics.push(parseUserRow(userRow));
      }
    }

    return teamMetrics;
  } catch (error) {
    console.error("Erro ao buscar métricas da equipe:", error);
    throw error;
  }
};
