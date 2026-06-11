import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, CheckCircle, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getCurrentWeek, isWeekFinalized, getMonthKey } from "@/utils/weeklyCalendar";
import { apurarSemana, isWeekAppraised } from "@/services/weeklyAchievements";
import { UserMetrics } from "@/data/mockData";

interface WeeklyAppraisalPanelProps {
  allMetrics: UserMetrics[];
  onAppraisalComplete?: () => void;
}

export const WeeklyAppraisalPanel = ({ allMetrics, onAppraisalComplete }: WeeklyAppraisalPanelProps) => {
  const [appraisedWeeks, setAppraisedWeeks] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState<number | null>(null);
  const [checking, setChecking] = useState(true);

  const mesAno = getMonthKey();
  const currentWeek = getCurrentWeek();

  useEffect(() => {
    checkAppraisedWeeks();
  }, []);

  const checkAppraisedWeeks = async () => {
    setChecking(true);
    const results: Record<number, boolean> = {};
    for (let w = 1; w <= 4; w++) {
      results[w] = await isWeekAppraised(w, mesAno);
    }
    setAppraisedWeeks(results);
    setChecking(false);
  };

  const handleApurar = async (weekNumber: number) => {
    if (allMetrics.length === 0) {
      toast.error("Nenhum dado de vendedor disponível para apuração");
      return;
    }

    setLoading(weekNumber);
    try {
      // Calcular metas acumuladas por semana
      const vendedores = allMetrics.map((m) => {
        const metas = [m.meta_semana1, m.meta_semana1 + m.meta_semana2, m.meta_semana1 + m.meta_semana2 + m.meta_semana3, m.meta_semana1 + m.meta_semana2 + m.meta_semana3 + m.meta_semana4, m.meta_semana1 + m.meta_semana2 + m.meta_semana3 + m.meta_semana4 + m.meta_semana5];
        return {
          nome: m.nome,
          faturamento: m.faturamento,
          metaAcumulada: metas[weekNumber - 1] || 0,
        };
      });

      const result = await apurarSemana(weekNumber, mesAno, vendedores);
      toast.success(
        `Semana ${weekNumber} apurada! ${result.bateram}/${result.total} vendedores bateram a meta.`
      );

      setAppraisedWeeks((prev) => ({ ...prev, [weekNumber]: true }));
      onAppraisalComplete?.();
    } catch (error) {
      console.error("Erro na apuração:", error);
      toast.error("Erro ao apurar resultados da semana");
    } finally {
      setLoading(null);
    }
  };

  if (checking) {
    return (
      <Card className="border-primary/20">
        <CardContent className="p-6 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm text-muted-foreground">Verificando apurações...</span>
        </CardContent>
      </Card>
    );
  }

  // Encontrar semanas que podem ser apuradas (finalizadas mas não apuradas)
  const weeksToAppraise = [1, 2, 3, 4].filter(
    (w) => isWeekFinalized(w) && !appraisedWeeks[w]
  );

  return (
    <Card className="border-primary/20 shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-primary" />
          <CardTitle className="text-base">Apuração de Missões Semanais</CardTitle>
          <Badge variant="outline" className="ml-auto text-xs">
            {mesAno}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((week) => {
            const finalized = isWeekFinalized(week);
            const appraised = appraisedWeeks[week];
            const isCurrent = week === currentWeek;

            return (
              <div
                key={week}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  appraised
                    ? "bg-green-500/5 border-green-500/20"
                    : finalized && !appraised
                    ? "bg-amber-500/5 border-amber-500/20"
                    : isCurrent
                    ? "bg-primary/5 border-primary/20"
                    : "bg-muted/30 border-border"
                }`}
              >
                <div className="flex items-center gap-2">
                  {appraised ? (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  ) : finalized ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />
                  )}
                  <span className="text-sm font-medium">Semana {week}</span>
                  {isCurrent && !finalized && (
                    <Badge variant="secondary" className="text-[10px]">
                      Em andamento
                    </Badge>
                  )}
                  {appraised && (
                    <Badge variant="default" className="text-[10px] bg-green-600">
                      Apurada ✓
                    </Badge>
                  )}
                </div>

                {finalized && !appraised && (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => handleApurar(week)}
                    disabled={loading !== null}
                    className="text-xs"
                  >
                    {loading === week ? (
                      <Loader2 className="w-3 h-3 animate-spin mr-1" />
                    ) : null}
                    Apurar Semana {week}
                  </Button>
                )}
              </div>
            );
          })}

          {weeksToAppraise.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-2">
              {Object.values(appraisedWeeks).some(Boolean)
                ? "Todas as semanas finalizadas já foram apuradas ✓"
                : "Nenhuma semana finalizada para apurar ainda."}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
