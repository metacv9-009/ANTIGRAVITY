import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { VendedorPerformance } from "@/utils/performanceCalculations";
import { getElapsedBusinessDays, getBusinessDaysInMonth } from "@/utils/businessDays";
import { DollarSign, Package, Users, TrendingUp, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList, Cell
} from "recharts";

interface BackOfficeConsolidatedProps {
  performances: VendedorPerformance[];
}

type SortColumn = "nome" | "faturamento" | "meta" | "percentual" | "projecao" | "margem" | "mix";
type SortDirection = "asc" | "desc";
type ChartFilter = "top10" | "top20" | "all";

const formatCurrency = (v: number) =>
  v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const shortName = (nome: string) => {
  const match = nome.match(/^[A-Z]\.[A-Z]\.[A-Z]\s+\d*\s*/);
  return match ? nome.slice(match[0].length) : nome;
};

const abbreviatedName = (nome: string) => {
  const clean = shortName(nome);
  const parts = clean.split(" ").filter(p => p.length > 0);
  if (parts.length <= 2) return clean;
  const last = parts[parts.length - 1];
  return last.length > 10 ? `${parts[0]} ${last[0]}.` : `${parts[0]} ${last}`;
};

const getPerformanceColor = (pct: number) => {
  if (pct >= 100) return "#16a34a";
  if (pct >= 70) return "#d97706";
  return "#dc2626";
};

const CustomChartTooltip = ({ active, payload, isCurrency }: any) => {
  if (!active || !payload?.length) return null;
  const data = payload[0];
  const name = data.payload?.fullName || data.payload?.name || data.name;
  const value = isCurrency
    ? `R$ ${formatCurrency(data.value)}`
    : `${data.value}%`;
  return (
    <div style={{
      background: "#fff",
      borderRadius: 8,
      boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
      padding: "10px 16px",
      border: "none",
    }}>
      <p style={{ color: "#334155", fontSize: 13, margin: 0 }}>{name}</p>
      <p style={{ color: "#1e3a8a", fontSize: 15, fontWeight: 700, margin: "4px 0 0" }}>{value}</p>
    </div>
  );
};

const FilterButtons = ({ filter, setFilter }: { filter: ChartFilter; setFilter: (f: ChartFilter) => void }) => (
  <div className="flex gap-1">
    {([["top10", "Top 10"], ["top20", "Top 20"], ["all", "Todos"]] as [ChartFilter, string][]).map(([key, label]) => (
      <Button
        key={key}
        variant={filter === key ? "default" : "outline"}
        size="sm"
        className="h-7 text-xs px-3"
        onClick={() => setFilter(key)}
      >
        {label}
      </Button>
    ))}
  </div>
);

const applyFilter = <T,>(data: T[], filter: ChartFilter): T[] => {
  if (filter === "top10") return data.slice(0, 10);
  if (filter === "top20") return data.slice(0, 20);
  return data;
};

export const BackOfficeConsolidated = ({ performances }: BackOfficeConsolidatedProps) => {
  const [sortColumn, setSortColumn] = useState<SortColumn>("percentual");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [revenueFilter, setRevenueFilter] = useState<ChartFilter>("top20");
  const [rankingFilter, setRankingFilter] = useState<ChartFilter>("top20");

  // Aggregated KPIs
  const totalFaturamento = performances.reduce((s, p) => s + p.metrics.faturamento, 0);
  const totalMeta = performances.reduce((s, p) => s + p.metrics.meta_faturamento, 0);
  const percentualGeral = totalMeta > 0 ? (totalFaturamento / totalMeta) * 100 : 0;
  const totalMix = performances.reduce((s, p) => s + p.metrics.mix, 0);
  const totalPositivacao = performances.reduce((s, p) => s + p.metrics.positivacao, 0);
  const margemMedia = performances.length > 0
    ? performances.reduce((s, p) => s + p.metrics.margem, 0) / performances.length
    : 0;

  // Revenue bar data (sorted desc)
  const revenueBarData = useMemo(() => {
    const sorted = [...performances]
      .sort((a, b) => b.metrics.faturamento - a.metrics.faturamento)
      .map(p => ({
        name: abbreviatedName(p.nome),
        fullName: shortName(p.nome),
        value: p.metrics.faturamento,
      }));
    return applyFilter(sorted, revenueFilter);
  }, [performances, revenueFilter]);

  // Ranking bar data (sorted by %)
  const rankingBarData = useMemo(() => {
    const sorted = [...performances]
      .sort((a, b) => b.percentualRitmo - a.percentualRitmo)
      .map(p => ({
        name: abbreviatedName(p.nome),
        fullName: shortName(p.nome),
        percentual: Number(p.percentualRitmo.toFixed(2)),
      }));
    return applyFilter(sorted, rankingFilter);
  }, [performances, rankingFilter]);

  // Table data with projection
  const today = new Date();
  const diasUteis = getElapsedBusinessDays(today);
  const diasTotais = getBusinessDaysInMonth(today);

  const tableData = useMemo(() => {
    const data = performances.map(p => {
      const pct = p.metrics.meta_faturamento > 0
        ? (p.metrics.faturamento / p.metrics.meta_faturamento) * 100 : 0;
      const projecao = diasUteis > 0 ? (p.metrics.faturamento / diasUteis) * diasTotais : 0;
      return {
        nome: shortName(p.nome),
        faturamento: p.metrics.faturamento,
        meta: p.metrics.meta_faturamento,
        percentual: pct,
        projecao,
        vaiBater: projecao >= p.metrics.meta_faturamento,
        margem: p.metrics.margem,
        mix: p.metrics.mix,
      };
    });

    data.sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDirection === "asc"
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    });
    return data;
  }, [performances, sortColumn, sortDirection, diasUteis, diasTotais]);

  const toggleSort = (col: SortColumn) => {
    if (sortColumn === col) {
      setSortDirection(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(col);
      setSortDirection("desc");
    }
  };

  const SortIcon = ({ col }: { col: SortColumn }) => {
    if (sortColumn !== col) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDirection === "asc"
      ? <ArrowUp className="w-3 h-3 ml-1" />
      : <ArrowDown className="w-3 h-3 ml-1" />;
  };

  const revenueChartHeight = Math.max(400, revenueBarData.length * 32);
  const rankingChartHeight = Math.max(400, rankingBarData.length * 32);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-amber-500" />
            <p className="text-xs text-muted-foreground truncate">Faturamento do Time</p>
          </div>
          <p className="text-lg font-bold">R$ {formatCurrency(totalFaturamento)}</p>
          <p className="text-xs text-muted-foreground">Meta: R$ {formatCurrency(totalMeta)}</p>
          <Progress
            value={Math.min(percentualGeral, 100)}
            className="mt-2 h-2"
            indicatorClassName={percentualGeral >= 100 ? "bg-green-500" : percentualGeral >= 70 ? "bg-amber-500" : "bg-red-500"}
          />
          <p className={`text-xs font-semibold mt-1 ${percentualGeral >= 100 ? "text-green-600" : percentualGeral >= 70 ? "text-amber-600" : "text-red-600"}`}>
            {percentualGeral.toFixed(2)}%
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-2">
            <Package className="w-4 h-4 text-amber-500" />
            <p className="text-xs text-muted-foreground truncate">Mix Total</p>
          </div>
          <p className="text-2xl font-bold">{totalMix}</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-4 h-4 text-amber-500" />
            <p className="text-xs text-muted-foreground truncate">Positivação Total</p>
          </div>
          <p className="text-2xl font-bold">{totalPositivacao}</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-amber-500" />
            <p className="text-xs text-muted-foreground truncate">Margem Média</p>
          </div>
          <p className="text-2xl font-bold">{margemMedia.toFixed(2)}%</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Share - Horizontal Bar Chart */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Faturamento por Vendedor</h3>
            <FilterButtons filter={revenueFilter} setFilter={setRevenueFilter} />
          </div>
          <ResponsiveContainer width="100%" height={revenueChartHeight}>
            <BarChart data={revenueBarData} layout="vertical" margin={{ left: 10, right: 80 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fontSize: 11, fill: "#64748b" }}
                interval={0}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomChartTooltip isCurrency />} />
              <Bar dataKey="value" fill="#1e3a8a" barSize={18} radius={[0, 6, 6, 0]}>
                <LabelList
                  dataKey="value"
                  position="right"
                  formatter={(v: number) => `R$ ${(v / 1000).toFixed(0)}k`}
                  style={{ fontSize: 10, fill: "#334155" }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Goal Ranking - Horizontal Bar with conditional colors */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Ranking de Atingimento (%)</h3>
            <FilterButtons filter={rankingFilter} setFilter={setRankingFilter} />
          </div>
          <ResponsiveContainer width="100%" height={rankingChartHeight}>
            <BarChart data={rankingBarData} layout="vertical" margin={{ left: 10, right: 50 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fontSize: 11, fill: "#64748b" }}
                interval={0}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomChartTooltip isCurrency={false} />} />
              <Bar dataKey="percentual" barSize={18} radius={[0, 6, 6, 0]}>
                {rankingBarData.map((entry, i) => (
                  <Cell key={i} fill={getPerformanceColor(entry.percentual)} />
                ))}
                <LabelList
                  dataKey="percentual"
                  position="right"
                  formatter={(v: number) => `${v}%`}
                  style={{ fontSize: 10, fill: "#334155" }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Sortable Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr className="border-b">
                {([
                  ["nome", "Nome"],
                  ["faturamento", "Vendido"],
                  ["meta", "Meta"],
                  ["percentual", "% Atingido"],
                  ["projecao", "Projeção"],
                  ["margem", "Margem"],
                  ["mix", "Mix"],
                ] as [SortColumn, string][]).map(([col, label]) => (
                  <th
                    key={col}
                    className="px-3 py-3 text-left cursor-pointer hover:bg-muted/80 select-none"
                    onClick={() => toggleSort(col)}
                  >
                    <span className="flex items-center text-xs font-semibold">
                      {label}
                      <SortIcon col={col} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, i) => (
                <tr key={i} className="border-b hover:bg-muted/30">
                  <td className="px-3 py-2 font-medium">{row.nome}</td>
                  <td className="px-3 py-2">R$ {formatCurrency(row.faturamento)}</td>
                  <td className="px-3 py-2">R$ {formatCurrency(row.meta)}</td>
                  <td className={`px-3 py-2 font-semibold ${row.percentual >= 100 ? "text-green-600" : row.percentual >= 70 ? "text-amber-600" : "text-red-600"}`}>
                    {row.percentual.toFixed(2)}%
                  </td>
                  <td className="px-3 py-2">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${row.vaiBater ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                      {row.vaiBater ? "✓ Vai bater" : "✗ Não bate"}
                    </span>
                  </td>
                  <td className="px-3 py-2">{row.margem.toFixed(2)}%</td>
                  <td className="px-3 py-2">{row.mix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Total count */}
      <p className="text-xs text-muted-foreground text-center">
        Total de vendedores: {performances.length}
      </p>
    </div>
  );
};
