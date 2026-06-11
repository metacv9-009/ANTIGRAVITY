import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { getRemainingBusinessDays, isLastBusinessDay } from "@/utils/businessDays";
import { UserMetrics } from "@/data/mockData";

interface KPIHealthMatrixProps {
  data: UserMetrics[];
}

type KPIStatus = 'success' | 'warning' | 'critical';

interface KPIData {
  status: KPIStatus;
  percentage: number;
  dailyRhythm: number;
  isGoalAchieved: boolean;
  isLastDay: boolean;
  remainingDays: number;
}

const calculateKPIData = (value: number, target: number): KPIData => {
  const percentage = target > 0 ? (value / target) * 100 : 0;
  const remainingDays = getRemainingBusinessDays(new Date());
  const gap = Math.max(target - value, 0);
  const dailyRhythm = remainingDays > 0 ? gap / remainingDays : 0;
  const isGoalAchieved = value >= target;
  const isLastDay = isLastBusinessDay(new Date());

  let status: KPIStatus;
  if (percentage >= 100) status = 'success';
  else if (percentage >= 80) status = 'warning';
  else status = 'critical';

  return { status, percentage, dailyRhythm, isGoalAchieved, isLastDay, remainingDays };
};

interface StatusCellProps {
  value: number;
  target: number;
  formatType: 'currency' | 'percentage' | 'number';
}

const StatusCell = ({ value, target, formatType }: StatusCellProps) => {
  const data = calculateKPIData(value, target);

  const formatValue = (v: number): string => {
    if (formatType === 'currency') {
      if (v >= 1000000) return `R$ ${(v / 1000000).toFixed(1)}M`;
      if (v >= 1000) return `R$ ${(v / 1000).toFixed(0)}k`;
      return `R$ ${v.toFixed(0)}`;
    }
    if (formatType === 'percentage') return `${v.toFixed(2)}%`;
    return v.toString();
  };

  const formatRhythm = (v: number): string => {
    if (formatType === 'currency') {
      if (v >= 1000) return `R$ ${(v / 1000).toFixed(1)}k/dia`;
      return `R$ ${v.toFixed(0)}/dia`;
    }
    if (formatType === 'percentage') return `+${v.toFixed(2)}%/dia`;
    return `+${Math.ceil(v)}/dia`;
  };

  const statusConfig = {
    success: { 
      icon: '🟢', 
      bg: 'bg-green-100 dark:bg-green-900/30',
      text: 'text-green-700 dark:text-green-400'
    },
    warning: { 
      icon: '🟡', 
      bg: 'bg-yellow-100 dark:bg-yellow-900/30',
      text: 'text-yellow-700 dark:text-yellow-400'
    },
    critical: { 
      icon: '🔴', 
      bg: 'bg-red-100 dark:bg-red-900/30',
      text: 'text-red-700 dark:text-red-400'
    },
  };

  return (
    <div 
      className={cn(
        "p-2 rounded-lg text-center min-w-[100px]", 
        statusConfig[data.status].bg
      )}
      title={`${data.percentage.toFixed(2)}% da meta`}
    >
      {/* Linha 1: Status + Valor */}
      <div className="flex items-center justify-center gap-1">
        <span className="text-sm">{statusConfig[data.status].icon}</span>
        <span className={cn("font-semibold text-sm", statusConfig[data.status].text)}>
          {formatValue(value)}
        </span>
      </div>

      {/* Linha 2: Projecao */}
      <div className="text-xs mt-1">
        {data.isGoalAchieved ? (
          <span className="text-green-600 dark:text-green-400 font-medium">✅ Meta batida!</span>
        ) : data.isLastDay ? (
          <span className="text-amber-600 dark:text-amber-400 font-medium">⚡ Último dia!</span>
        ) : (
          <span className="text-blue-600 dark:text-blue-400">🎯 {formatRhythm(data.dailyRhythm)}</span>
        )}
      </div>
    </div>
  );
};

const KPIHealthMatrix = ({ data }: KPIHealthMatrixProps) => {
  const remainingDays = getRemainingBusinessDays(new Date());

  if (data.length === 0) {
    return (
      <Card className="p-6">
        <p className="text-center text-muted-foreground">Nenhum dado disponível</p>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      {/* Header com informacao de dias uteis */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-semibold text-foreground">Matriz de Saúde dos KPIs</h3>
          <p className="text-sm text-muted-foreground">
            Visão qualitativa + projeção para bater metas
          </p>
        </div>
        <Badge variant="outline" className="text-blue-600 dark:text-blue-400 border-blue-300">
          📅 {remainingDays} dias úteis restantes
        </Badge>
      </div>

      {/* Tabela */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[150px]">Vendedor</TableHead>
              <TableHead className="text-center">Faturamento</TableHead>
              <TableHead className="text-center">Margem</TableHead>
              <TableHead className="text-center">Mix</TableHead>
              <TableHead className="text-center">Positivação</TableHead>
              <TableHead className="text-center">H. Corte</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((vendedor) => (
              <TableRow key={vendedor.nome}>
                <TableCell className="font-medium text-sm">
                  {vendedor.nome.length > 20 
                    ? `${vendedor.nome.substring(0, 20)}...` 
                    : vendedor.nome
                  }
                </TableCell>
                <TableCell>
                  <StatusCell 
                    value={vendedor.faturamento} 
                    target={vendedor.meta_faturamento} 
                    formatType="currency" 
                  />
                </TableCell>
                <TableCell>
                  <StatusCell 
                    value={vendedor.margem} 
                    target={vendedor.meta_margem} 
                    formatType="percentage" 
                  />
                </TableCell>
                <TableCell>
                  <StatusCell 
                    value={vendedor.mix} 
                    target={vendedor.meta_mix} 
                    formatType="number" 
                  />
                </TableCell>
                <TableCell>
                  <StatusCell 
                    value={vendedor.positivacao} 
                    target={vendedor.meta_positivacao} 
                    formatType="number" 
                  />
                </TableCell>
                <TableCell>
                  <StatusCell 
                    value={vendedor.horario_corte} 
                    target={80} 
                    formatType="percentage" 
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Legenda */}
      <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t text-sm text-muted-foreground">
        <span>🟢 Ótimo (≥100%)</span>
        <span>🟡 Atenção (80-99%)</span>
        <span>🔴 Crítico (&lt;80%)</span>
      </div>
    </Card>
  );
};

export default KPIHealthMatrix;
