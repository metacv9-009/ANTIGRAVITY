import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TrendingUp, DollarSign } from "lucide-react";
import { UserMetrics, MonthlyData } from "@/data/mockData";
import SalesEvolutionChart from "@/components/SalesEvolutionChart";

type ViewMode = "empresa" | "individual";

interface GlobalTrendAnalysisProps {
  allMetrics: UserMetrics[];
  globalMonthly: MonthlyData[];
  targetRevenue: number;
  currentRevenue: number;
  selectedVendedor: string;
  onVendedorChange: (vendedor: string) => void;
}

const CURRENT_MONTH_LABEL = "Fev/26";

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

const GlobalTrendAnalysis = ({
  allMetrics,
  globalMonthly,
  targetRevenue,
  currentRevenue,
  selectedVendedor,
  onVendedorChange,
}: GlobalTrendAnalysisProps) => {
  const viewMode: ViewMode = selectedVendedor ? "individual" : "empresa";

  const vendedorNames = useMemo(
    () => allMetrics.map((m) => m.nome).sort(),
    [allMetrics]
  );

  // Inject current month real-time data into global monthly
  const enrichedGlobalMonthly = useMemo(() => {
    const existing = globalMonthly.filter(
      (d) => d.mes !== CURRENT_MONTH_LABEL
    );
    return [
      ...existing,
      { mes: CURRENT_MONTH_LABEL, valor: currentRevenue, meta: targetRevenue },
    ];
  }, [globalMonthly, currentRevenue, targetRevenue]);

  const chartData = useMemo(() => {
    if (viewMode === "empresa") return enrichedGlobalMonthly;
    const vendedor = allMetrics.find((m) => m.nome === selectedVendedor);
    return vendedor?.historicoMensal?.filter((d) => d.valor > 0) || [];
  }, [viewMode, enrichedGlobalMonthly, allMetrics, selectedVendedor]);

  const atingimento = targetRevenue > 0 ? (currentRevenue / targetRevenue) * 100 : 0;
  const gap = targetRevenue - currentRevenue;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Análise de Tendência Global
        </CardTitle>

        <div className="flex flex-wrap items-center gap-3 mt-3">
          <div className="flex gap-1">
            <Button
              variant={viewMode === "empresa" ? "default" : "outline"}
              size="sm"
              onClick={() => onVendedorChange("")}
            >
              Empresa
            </Button>
            <Button
              variant={viewMode === "individual" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                if (!selectedVendedor && vendedorNames.length > 0) {
                  onVendedorChange(vendedorNames[0]);
                }
              }}
            >
              Individual
            </Button>
          </div>

          {(viewMode === "individual" || selectedVendedor) && (
            <Select value={selectedVendedor} onValueChange={onVendedorChange}>
              <SelectTrigger className="w-full max-w-sm">
                <SelectValue placeholder="Escolher vendedor..." />
              </SelectTrigger>
              <SelectContent>
                {vendedorNames.map((nome) => (
                  <SelectItem key={nome} value={nome}>
                    {nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

      </CardHeader>

      <CardContent className="pt-0">
        {chartData.length > 0 ? (
          <SalesEvolutionChart
            data={chartData}
            title=""
            showMeta={viewMode === "empresa"}
          />
        ) : (
          <div className="h-[320px] flex items-center justify-center text-muted-foreground text-sm">
            {viewMode === "individual" && !selectedVendedor
              ? "Selecione um vendedor para ver o histórico"
              : "Sem dados de histórico disponíveis"}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default GlobalTrendAnalysis;
