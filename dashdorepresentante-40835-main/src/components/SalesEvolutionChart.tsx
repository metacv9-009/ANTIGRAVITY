import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ComposedChart,
  Line,
  Bar,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp, BarChart3, Activity } from "lucide-react";
import { MonthlyData } from "@/data/mockData";

type ChartType = "line" | "bar" | "area";

interface SalesEvolutionChartProps {
  data: MonthlyData[];
  title?: string;
  showMeta?: boolean;
}

const formatCurrencyShort = (value: number): string => {
  if (value >= 1000000) return `R$ ${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `R$ ${(value / 1000).toFixed(0)}k`;
  return `R$ ${value.toFixed(0)}`;
};

const formatCurrencyFull = (value: number): string => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const SalesEvolutionChart = ({
  data,
  title = "Minha Evolução",
  showMeta = true,
}: SalesEvolutionChartProps) => {
  const [chartType, setChartType] = useState<ChartType>("line");
  const [startMonth, setStartMonth] = useState<string>("");
  const [endMonth, setEndMonth] = useState<string>("");

  const validData = useMemo(() => data.filter((d) => d.valor > 0), [data]);

  const availableMonths = useMemo(() => validData.map((d) => d.mes), [validData]);

  const filteredData = useMemo(() => {
    if (!validData.length) return [];
    const startIdx = startMonth ? availableMonths.indexOf(startMonth) : 0;
    const endIdx = endMonth ? availableMonths.indexOf(endMonth) : availableMonths.length - 1;
    return validData.slice(Math.max(0, startIdx), Math.min(availableMonths.length, endIdx + 1));
  }, [validData, availableMonths, startMonth, endMonth]);

  const hasMeta = useMemo(
    () => showMeta && filteredData.some((d) => d.meta && d.meta > 0),
    [showMeta, filteredData]
  );

  const maxValue = useMemo(() => {
    const vals = filteredData.map((d) => d.valor);
    if (hasMeta) vals.push(...filteredData.map((d) => d.meta || 0));
    return Math.max(...vals, 0) * 1.15;
  }, [filteredData, hasMeta]);

  if (validData.length === 0) return null;

  const chartTypeButtons: { type: ChartType; icon: typeof TrendingUp; label: string }[] = [
    { type: "line", icon: TrendingUp, label: "Linha" },
    { type: "bar", icon: BarChart3, label: "Barra" },
    { type: "area", icon: Activity, label: "Área" },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          {title}
        </CardTitle>

        <div className="flex flex-wrap items-center gap-2 mt-3">
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">De:</span>
            <Select value={startMonth} onValueChange={setStartMonth}>
              <SelectTrigger className="h-7 w-[90px] text-xs">
                <SelectValue placeholder={availableMonths[0] || "—"} />
              </SelectTrigger>
              <SelectContent>
                {availableMonths.map((m) => (
                  <SelectItem key={m} value={m} className="text-xs">
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">Até:</span>
            <Select value={endMonth} onValueChange={setEndMonth}>
              <SelectTrigger className="h-7 w-[90px] text-xs">
                <SelectValue placeholder={availableMonths[availableMonths.length - 1] || "—"} />
              </SelectTrigger>
              <SelectContent>
                {availableMonths.map((m) => (
                  <SelectItem key={m} value={m} className="text-xs">
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-1 ml-auto">
            {chartTypeButtons.map(({ type, icon: Icon, label }) => (
              <Button
                key={type}
                variant={chartType === type ? "default" : "outline"}
                size="sm"
                className="h-7 px-2 text-xs gap-1"
                onClick={() => setChartType(type)}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={filteredData}
              margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
            >
              <defs>
                <linearGradient id="colorValorArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="mes"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCurrencyShort(v)}
                domain={[0, maxValue]}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                width={55}
              />
              <Tooltip
                formatter={(value: number, name: string) => [
                  formatCurrencyFull(value),
                  name === "valor" ? "Realizado" : "Meta",
                ]}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />

              {chartType === "bar" && (
                <Bar
                  dataKey="valor"
                  fill="hsl(var(--primary))"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={50}
                />
              )}
              {chartType === "area" && (
                <Area
                  type="monotone"
                  dataKey="valor"
                  stroke="hsl(var(--primary))"
                  fill="url(#colorValorArea)"
                  strokeWidth={2}
                />
              )}
              {chartType === "line" && (
                <Line
                  type="monotone"
                  dataKey="valor"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2.5}
                  dot={{
                    r: 4,
                    fill: "hsl(var(--primary))",
                    strokeWidth: 2,
                    stroke: "hsl(var(--background))",
                  }}
                  activeDot={{ r: 6 }}
                />
              )}

              {hasMeta && (
                <Line
                  type="monotone"
                  dataKey="meta"
                  stroke="hsl(var(--destructive))"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {hasMeta && (
          <div className="flex items-center justify-center gap-6 mt-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-primary" />
              <span>Realizado</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 border-t-2 border-dashed border-destructive" />
              <span>Meta</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SalesEvolutionChart;
