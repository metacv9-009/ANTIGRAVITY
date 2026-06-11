import { DollarSign, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface FaturamentoSuperCardProps {
  faturamento: number;
  metaFaturamento: number;
  metaSemana1: number;
  metaSemana2: number;
  metaSemana3: number;
  metaSemana4: number;
  metaSemana5: number;
  realizadoSemana1: number;
  realizadoSemana2: number;
  realizadoSemana3: number;
  realizadoSemana4: number;
  realizadoSemana5: number;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const getBarColor = (percentage: number) => {
  if (percentage >= 100) return "bg-green-500";
  if (percentage >= 70) return "bg-amber-500";
  return "bg-destructive";
};

const getTextColor = (percentage: number) => {
  if (percentage >= 100) return "text-green-600";
  if (percentage >= 70) return "text-amber-600";
  return "text-destructive";
};

interface WeekProgress {
  week: number;
  realizado: number;
  meta: number;
}

export const FaturamentoSuperCard = ({
  faturamento, metaFaturamento,
  metaSemana1, metaSemana2, metaSemana3, metaSemana4, metaSemana5,
  realizadoSemana1, realizadoSemana2, realizadoSemana3, realizadoSemana4, realizadoSemana5,
}: FaturamentoSuperCardProps) => {
  const percentage = metaFaturamento > 0 ? (faturamento / metaFaturamento) * 100 : 0;
  const progressValue = Math.min(Math.max(percentage, 0), 100);

  const weeks: WeekProgress[] = [
    { week: 1, realizado: realizadoSemana1, meta: metaSemana1 },
    { week: 2, realizado: realizadoSemana2, meta: metaSemana2 },
    { week: 3, realizado: realizadoSemana3, meta: metaSemana3 },
    { week: 4, realizado: realizadoSemana4, meta: metaSemana4 },
    { week: 5, realizado: realizadoSemana5, meta: metaSemana5 },
  ].filter(w => w.meta > 0);

  return (
    <Card className="col-span-full border-primary/20 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <DollarSign className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base sm:text-lg">Faturamento do Mês</CardTitle>
            <div className="flex items-baseline gap-2 mt-1 flex-wrap">
              <span className="text-lg sm:text-2xl font-bold text-foreground">{formatCurrency(faturamento)}</span>
              <span className="text-xs sm:text-sm text-muted-foreground">/ Meta: {formatCurrency(metaFaturamento)}</span>
            </div>
          </div>
          <span className={cn(
            "text-lg sm:text-2xl font-bold",
            percentage >= 100 ? "text-green-500" : percentage >= 50 ? "text-amber-500" : "text-destructive"
          )}>
            {percentage.toFixed(2)}%
          </span>
        </div>
        <Progress
          value={progressValue}
          className="h-3 mt-2"
          indicatorClassName={cn(
            percentage >= 100 ? "bg-green-500" : percentage >= 50 ? "bg-amber-500" : "bg-destructive"
          )}
        />
      </CardHeader>

      {weeks.length > 0 && (
        <CardContent className="pt-2">
          <div className="flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">🎯 Metas Semanais</span>
          </div>
          <div className="space-y-3">
            {weeks.map((w) => {
              const pct = w.meta > 0 ? (w.realizado / w.meta) * 100 : 0;
              const displayPct = Math.min(pct, 100);
              return (
                <div key={w.week}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs sm:text-sm font-medium text-foreground">Semana {w.week}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm text-muted-foreground">
                        {formatCurrency(w.realizado)} / Meta: {formatCurrency(w.meta)}
                      </span>
                      <span className={cn("text-xs sm:text-sm font-bold", getTextColor(pct))}>
                        {pct.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                  <Progress
                    value={displayPct}
                    className="h-2.5"
                    indicatorClassName={getBarColor(pct)}
                  />
                </div>
              );
            })}
          </div>
        </CardContent>
      )}
    </Card>
  );
};
