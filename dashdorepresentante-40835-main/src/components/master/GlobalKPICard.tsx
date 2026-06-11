import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LucideIcon, CheckCircle2, XCircle } from "lucide-react";

interface GlobalKPICardProps {
  title: string;
  realizado: number;
  meta: number;
  format: (v: number) => string;
  icon: LucideIcon;
  iconColor?: string;
}

const getProgressColor = (pct: number) =>
  pct >= 90 ? "bg-green-500" : pct >= 50 ? "bg-yellow-500" : "bg-red-500";

const getTextColor = (pct: number) =>
  pct >= 90 ? "text-green-600" : pct >= 50 ? "text-yellow-600" : "text-red-600";

const GlobalKPICard = ({
  title,
  realizado,
  meta,
  format,
  icon: Icon,
  iconColor = "text-primary",
}: GlobalKPICardProps) => {
  const pct = meta > 0 ? (realizado / meta) * 100 : 0;
  const pctClamped = Math.min(pct, 100);
  const hit = meta > 0 && realizado >= meta;
  const faltam = Math.max(meta - realizado, 0);

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        {/* Header: icon + title + badge */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className={`p-1.5 rounded-full bg-primary/10 ${iconColor} shrink-0`}>
              <Icon className="h-4 w-4" />
            </div>
            <span className="text-xs font-medium text-muted-foreground truncate">{title}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0 ml-1">
            <span className={`text-xs font-bold ${getTextColor(pct)}`}>
              {pct.toFixed(2)}%
            </span>
            {hit ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
            ) : (
              <XCircle className="h-3.5 w-3.5 text-red-400" />
            )}
          </div>
        </div>

        {/* Progress bar */}
        <Progress value={pctClamped} className="h-2 mb-3" indicatorClassName={getProgressColor(pct)} />

        {/* Values */}
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-foreground truncate">{format(realizado)}</span>
            <span className="text-xs text-muted-foreground whitespace-nowrap">Meta: {format(meta)}</span>
          </div>
          {faltam > 0 && (
            <p className="text-xs text-destructive truncate">Faltam: {format(faltam)}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default GlobalKPICard;
