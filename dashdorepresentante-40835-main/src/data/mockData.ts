export interface MonthlyData {
  mes: string;
  valor: number;
  meta?: number;
}

export interface UserMetrics {
  nome: string;
  faturamento: number;
  positivacao: number;
  margem: number;
  mix: number;
  comissao: number;
  horario_corte: number;
  
  bonificacao: number;
  bonificacao_extra: number;
  meta_faturamento: number;
  meta_positivacao: number;
  meta_margem: number;
  meta_mix: number;
  meta_diaria: number;
  realizado_desafio_diario: number;
  meta_desafio_diario: number;
  mensagem?: string;
  historicoMensal?: MonthlyData[];
  meta_semana1: number;
  meta_semana2: number;
  meta_semana3: number;
  meta_semana4: number;
  meta_semana5: number;
  realizado_semana1: number;
  realizado_semana2: number;
  realizado_semana3: number;
  realizado_semana4: number;
  realizado_semana5: number;
}

// Mock data - será substituído pela integração com Google Sheets
export const mockMetrics: Record<string, UserMetrics> = {
  "A.C.P 10 Fabio Gomes Aguiar": {
    nome: "A.C.P 10 Fabio Gomes Aguiar",
    faturamento: 125000,
    positivacao: 85,
    margem: 28.5,
    mix: 42,
    comissao: 3500,
    horario_corte: 63,
    
    bonificacao: 100,
    bonificacao_extra: 75,
    meta_faturamento: 150000,
    meta_positivacao: 100,
    meta_margem: 30,
    meta_mix: 50,
    meta_diaria: 150000 / 23,
    realizado_desafio_diario: 5000,
    meta_desafio_diario: 6500,
    meta_semana1: 0, meta_semana2: 0, meta_semana3: 0, meta_semana4: 0, meta_semana5: 0,
    realizado_semana1: 0, realizado_semana2: 0, realizado_semana3: 0, realizado_semana4: 0, realizado_semana5: 0,
  },
  "A.S.P 1 Felipe Lucio Pedro": {
    nome: "A.S.P 1 Felipe Lucio Pedro",
    faturamento: 98000,
    positivacao: 72,
    margem: 31.2,
    mix: 48,
    comissao: 2800,
    horario_corte: 74,
    
    bonificacao: 150,
    bonificacao_extra: 120,
    meta_faturamento: 120000,
    meta_positivacao: 90,
    meta_margem: 32,
    meta_mix: 50,
    meta_diaria: 120000 / 23,
    realizado_desafio_diario: 4500,
    meta_desafio_diario: 5200,
    meta_semana1: 0, meta_semana2: 0, meta_semana3: 0, meta_semana4: 0, meta_semana5: 0,
    realizado_semana1: 0, realizado_semana2: 0, realizado_semana3: 0, realizado_semana4: 0, realizado_semana5: 0,
  },
  // Adicione dados para outros usuários conforme necessário
  // Por enquanto, vamos usar dados genéricos para usuários sem dados específicos
};

export const getDefaultMetrics = (nome: string): UserMetrics => ({
  nome,
  faturamento: 80000,
  positivacao: 65,
  margem: 25.8,
  mix: 38,
  comissao: 2000,
  horario_corte: 70,
  
  bonificacao: 50,
  bonificacao_extra: 0,
  meta_faturamento: 100000,
  meta_positivacao: 80,
  meta_margem: 30,
  meta_mix: 45,
  meta_diaria: 100000 / 23,
  realizado_desafio_diario: 0,
  meta_desafio_diario: 0,
  meta_semana1: 0, meta_semana2: 0, meta_semana3: 0, meta_semana4: 0, meta_semana5: 0,
  realizado_semana1: 0, realizado_semana2: 0, realizado_semana3: 0, realizado_semana4: 0, realizado_semana5: 0,
});
