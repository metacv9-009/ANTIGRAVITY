import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DollarSign, CheckCircle2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getBusinessDaysInMonth,
  getElapsedBusinessDays,
  getRemainingBusinessDays,
} from "@/utils/businessDays";

interface FaturamentoHeroCardProps {
  realizado: number;
  meta: number;
}

const formatCurrency = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(v);

const FaturamentoHeroCard = ({ realizado, meta }: FaturamentoHeroCardProps) => {
  const pct = meta > 0 ? (realizado / meta) * 100 : 0;
  const pctClamped = Math.min(pct, 100);
  const hit = meta > 0 && realizado >= meta;

  const today = new Date();
  const totalBusinessDays = getBusinessDaysInMonth(today);
  const elapsed = getElapsedBusinessDays(today);
  const remaining = getRemainingBusinessDays(today);

  const statusColor =
    pct >= 90
      ? "from-green-500 to-emerald-600"
      : pct >= 50
      ? "from-amber-500 to-orange-600"
      : "from-red-500 to-rose-600";

  const progressColor =
    pct >= 90 ? "bg-green-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500";

  return (
    <Card className="relative overflow-hidden border-2 border-primary/20 shadow-xl bg-gradient-to-br from-card via-card to-primary/5">
      <div className={cn("absolute top-0 left-0 right-0 h-1 bg-gradient-to-r", statusColor)} />

      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className={cn("p-3 rounded-xl bg-gradient-to-br shadow-lg", statusColor)}>
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Faturamento Global
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {elapsed} de {totalBusinessDays} dias úteis · {remaining} restantes
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hit ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/10 text-green-700 border border-green-500/30">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-xs font-bold">META BATIDA</span>
              </div>
            ) : pct < 50 ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500/10 text-red-700 border border-red-500/30">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-xs font-bold">CRÍTICO</span>
              </div>
            ) : null}
          </div>
        </div>

        <div>
          <p className="text-xs text-muted-foreground mb-1">Realizado</p>
          <p className="text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
            {formatCurrency(realizado)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default FaturamentoHeroCard;
