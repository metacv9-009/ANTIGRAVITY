import { UserMetrics } from "@/data/mockData";

export type PerformanceCategory = 'urgente' | 'atencao' | 'atingida' | 'excepcional';

export interface VendedorPerformance {
  nome: string;
  metrics: UserMetrics;
  percentualRitmo: number;
  categoria: PerformanceCategory;
}

// Calcula o % de atingimento do ritmo baseado no faturamento vs meta
export const calculateRhythmPercentage = (metrics: UserMetrics): number => {
  if (metrics.meta_faturamento === 0) return 0;
  return (metrics.faturamento / metrics.meta_faturamento) * 100;
};

// Categoriza o vendedor baseado no percentual de ritmo
export const categorizePerformance = (percentual: number): PerformanceCategory => {
  if (percentual < 70) return 'urgente';
  if (percentual < 100) return 'atencao';
  if (percentual <= 120) return 'atingida';
  return 'excepcional';
};

// Processa métricas de toda a equipe
export const processTeamPerformance = (teamMetrics: UserMetrics[]): VendedorPerformance[] => {
  return teamMetrics.map(metrics => {
    const percentualRitmo = calculateRhythmPercentage(metrics);
    return {
      nome: metrics.nome,
      metrics,
      percentualRitmo,
      categoria: categorizePerformance(percentualRitmo)
    };
  });
};

// Agrupa vendedores por categoria
export const groupByCategory = (performances: VendedorPerformance[]): Record<PerformanceCategory, VendedorPerformance[]> => {
  return {
    urgente: performances.filter(p => p.categoria === 'urgente'),
    atencao: performances.filter(p => p.categoria === 'atencao'),
    atingida: performances.filter(p => p.categoria === 'atingida'),
    excepcional: performances.filter(p => p.categoria === 'excepcional')
  };
};

// Calcula estatísticas de distribuição para o gráfico de pizza
export const calculateDistribution = (performances: VendedorPerformance[]) => {
  const total = performances.length;
  if (total === 0) return [];

  const grouped = groupByCategory(performances);
  
  return [
    {
      name: 'Abaixo da Meta',
      value: grouped.urgente.length + grouped.atencao.length,
      color: '#374151', // gray-700
      percentage: ((grouped.urgente.length + grouped.atencao.length) / total) * 100
    },
    {
      name: 'Meta Atingida',
      value: grouped.atingida.length,
      color: '#3b82f6', // blue-500
      percentage: (grouped.atingida.length / total) * 100
    },
    {
      name: 'Excepcional',
      value: grouped.excepcional.length,
      color: '#f59e0b', // amber-500
      percentage: (grouped.excepcional.length / total) * 100
    }
  ].filter(item => item.value > 0);
};
