import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getRemainingBusinessDays, isLastBusinessDay } from "@/utils/businessDays";

interface KPICardProps {
  title: string;
  current: number;
  target: number;
  formatValue?: (value: number) => string;
  icon?: React.ReactNode;
  enablePulseAlert?: boolean;
  formatType?: 'currency' | 'percentage' | 'number';
  showDailyRhythm?: boolean;
}

export const KPICard = ({ 
  title, 
  current, 
  target, 
  formatValue, 
  icon, 
  enablePulseAlert = false,
  formatType = 'number',
  showDailyRhythm = true
}: KPICardProps) => {
  const percentage = target > 0 ? (current / target) * 100 : 0;
  const progressValue = Math.min(Math.max(percentage, 0), 100);
  const remaining = Math.max(100 - percentage, 0);
  
  // Regra do Dia 15: alertas só ativam a partir do dia 15
  const today = new Date();
  const currentDay = today.getDate();
  const isAlertPeriod = currentDay >= 15;
  const isCritical = percentage < 50;
  const shouldPulse = enablePulseAlert && isAlertPeriod && isCritical;
  
  // Cálculos de Ritmo Diário
  const remainingDays = getRemainingBusinessDays(today);
  const isLastDay = isLastBusinessDay(today);
  const isGoalAchieved = current >= target;
  const gap = Math.max(target - current, 0);
  const dailyRhythm = remainingDays > 0 ? gap / remainingDays : 0;
  
  const getStatusColor = () => {
    if (percentage >= 90) return "success";
    if (percentage >= 50) return "warning";
    return "destructive";
  };

  const getProgressColor = () => {
    if (percentage >= 90) return "bg-green-500";
    if (percentage >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  const formatDisplay = formatValue || ((v) => v.toLocaleString("pt-BR"));

  // Formata o valor do ritmo diário de acordo com o tipo
  const formatRhythm = (value: number): string => {
    if (formatType === 'currency') {
      return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value);
    }
    if (formatType === 'percentage') {
      return `${value.toFixed(2)}%`;
    }
    // Número inteiro (Mix, Positivação)
    return Math.ceil(value).toLocaleString("pt-BR");
  };

  const cardClasses = shouldPulse 
    ? "p-6 transition-all hover:shadow-lg animate-pulse-critical bg-red-50 border-2 border-red-500 dark:bg-red-950/30 dark:border-red-700"
    : "p-6 transition-all hover:shadow-lg";

  return (
    <Card className={cardClasses}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-muted-foreground mb-1">{title}</h3>
          <p className="text-3xl font-bold text-foreground">{formatDisplay(current)}</p>
        </div>
        {icon && <div className="text-primary opacity-20">{icon}</div>}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Meta:</span>
          <span className="font-semibold text-foreground">{formatDisplay(target)}</span>
        </div>

        <div className="space-y-2">
          <Progress 
            value={progressValue} 
            className="h-3"
            indicatorClassName={getProgressColor()}
          />
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">{percentage.toFixed(2)}% atingido</span>
            {remaining > 0 && (
              <span className={`font-medium ${
                getStatusColor() === "success" ? "text-success" :
                getStatusColor() === "warning" ? "text-warning" :
                "text-destructive"
              }`}>
                Faltam {remaining.toFixed(2)}%
              </span>
            )}
          </div>
        </div>

        {/* Ritmo Diário Necessário */}
        {showDailyRhythm && (
          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-xs text-center font-medium">
              {isGoalAchieved ? (
                <span className="text-green-600 dark:text-green-400">Meta Batida! 🚀</span>
              ) : isLastDay ? (
                <span className="text-amber-600 dark:text-amber-400">⚡ Hoje é o dia decisivo!</span>
              ) : (
                <span className="text-blue-600 dark:text-blue-400">
                  🎯 Para bater a meta: {formatRhythm(dailyRhythm)} / dia
                </span>
              )}
            </p>
            {!isGoalAchieved && !isLastDay && remainingDays > 0 && (
              <p className="text-xs text-muted-foreground text-center mt-1">
                ({remainingDays} dias úteis restantes)
              </p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
