import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ArrowUpDown, CheckCircle2, XCircle } from "lucide-react";
import { UserMetrics } from "@/data/mockData";

interface Props {
  data: UserMetrics[];
}

const META_HORARIO_CORTE = 80;

type FilterStatus = "all" | "bateu" | "nao-bateu";
type FocusKPI = "all" | "fat" | "mix" | "margem" | "hc";

const getProgressColor = (pct: number) =>
  pct >= 90 ? "bg-green-500" : pct >= 50 ? "bg-yellow-500" : "bg-red-500";

const getTextColor = (pct: number) =>
  pct >= 90 ? "text-green-600" : pct >= 50 ? "text-yellow-600" : "text-red-600";

const formatCurrency = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);

interface KPIRow {
  key: string;
  label: string;
  realizado: number;
  meta: number;
  format: (v: number) => string;
}

const buildKPIs = (m: UserMetrics): KPIRow[] => [
  { key: "fat", label: "Faturamento", realizado: m.faturamento, meta: m.meta_faturamento, format: formatCurrency },
  { key: "mix", label: "Mix", realizado: m.mix, meta: m.meta_mix, format: (v) => Math.round(v).toLocaleString("pt-BR") },
  { key: "margem", label: "Margem", realizado: m.margem, meta: m.meta_margem, format: (v) => `${v.toFixed(2)}%` },
  { key: "hc", label: "Horário Corte", realizado: m.horario_corte || 0, meta: META_HORARIO_CORTE, format: (v) => `${v.toFixed(2)}%` },
];

const safePct = (realizado: number, meta: number) =>
  meta > 0 ? Math.min((realizado / meta) * 100, 999) : 0;

const calcAvg = (m: UserMetrics) => {
  const kpis = buildKPIs(m);
  const pcts = kpis.map((k) => safePct(k.realizado, k.meta));
  return pcts.reduce((a, b) => a + b, 0) / pcts.length;
};

const bateu = (realizado: number, meta: number) => meta > 0 && realizado >= meta;

const FilterSelect = ({ label, value, onChange }: { label: string; value: FilterStatus; onChange: (v: FilterStatus) => void }) => (
  <Select value={value} onValueChange={(v) => onChange(v as FilterStatus)}>
    <SelectTrigger className="w-[140px] h-8 text-xs">
      <SelectValue placeholder={label} />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">{label}: Todos</SelectItem>
      <SelectItem value="bateu">✅ Bateu</SelectItem>
      <SelectItem value="nao-bateu">❌ Não bateu</SelectItem>
    </SelectContent>
  </Select>
);

const VendedorPerformanceAnalysis = ({ data }: Props) => {
  const [search, setSearch] = useState("");
  const [sortAsc, setSortAsc] = useState(false);
  const [filterFat, setFilterFat] = useState<FilterStatus>("all");
  const [filterMix, setFilterMix] = useState<FilterStatus>("all");
  const [filterMargem, setFilterMargem] = useState<FilterStatus>("all");
  const [filterHC, setFilterHC] = useState<FilterStatus>("all");
  const [focusKPI, setFocusKPI] = useState<FocusKPI>("all");

  const getFocusKPIData = (m: UserMetrics) => {
    const map: Record<Exclude<FocusKPI, "all">, KPIRow> = {
      fat: { key: "fat", label: "Faturamento", realizado: m.faturamento, meta: m.meta_faturamento, format: formatCurrency },
      mix: { key: "mix", label: "Mix", realizado: m.mix, meta: m.meta_mix, format: (v) => Math.round(v).toLocaleString("pt-BR") },
      margem: { key: "margem", label: "Margem", realizado: m.margem, meta: m.meta_margem, format: (v) => `${v.toFixed(2)}%` },
      hc: { key: "hc", label: "Horário Corte", realizado: m.horario_corte || 0, meta: META_HORARIO_CORTE, format: (v) => `${v.toFixed(2)}%` },
    };
    return map[focusKPI as Exclude<FocusKPI, "all">];
  };

  const sorted = useMemo(() => {
    let filtered = data.filter((m) => {
      if (!m.nome.toLowerCase().includes(search.toLowerCase())) return false;

      const checkFilter = (status: FilterStatus, realizado: number, meta: number) => {
        if (status === "all") return true;
        return status === "bateu" ? bateu(realizado, meta) : !bateu(realizado, meta);
      };

      if (!checkFilter(filterFat, m.faturamento, m.meta_faturamento)) return false;
      if (!checkFilter(filterMix, m.mix, m.meta_mix)) return false;
      if (!checkFilter(filterMargem, m.margem, m.meta_margem)) return false;
      if (!checkFilter(filterHC, m.horario_corte || 0, META_HORARIO_CORTE)) return false;

      // In focus mode, only show those who did NOT hit the target
      if (focusKPI !== "all") {
        const kpi = getFocusKPIData(m);
        if (kpi && bateu(kpi.realizado, kpi.meta)) return false;
      }

      return true;
    });

    if (focusKPI !== "all") {
      // Sort by % ascending (furthest from target first)
      filtered.sort((a, b) => {
        const kpiA = getFocusKPIData(a);
        const kpiB = getFocusKPIData(b);
        const pctA = kpiA ? safePct(kpiA.realizado, kpiA.meta) : 0;
        const pctB = kpiB ? safePct(kpiB.realizado, kpiB.meta) : 0;
        return pctA - pctB;
      });
    } else {
      filtered.sort((a, b) => {
        const diff = calcAvg(b) - calcAvg(a);
        return sortAsc ? -diff : diff;
      });
    }

    return filtered;
  }, [data, search, sortAsc, filterFat, filterMix, filterMargem, filterHC, focusKPI]);

  return (
    <Card className="p-4 md:p-6">
      {/* Search + Sort */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar vendedor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => setSortAsc(!sortAsc)}>
          <ArrowUpDown className="h-4 w-4 mr-2" />
          {sortAsc ? "Menor atingimento" : "Maior atingimento"}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Select value={focusKPI} onValueChange={(v) => setFocusKPI(v as FocusKPI)}>
          <SelectTrigger className="w-[160px] h-8 text-xs border-primary/50 bg-primary/5">
            <SelectValue placeholder="Foco em KPI" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">🔍 Todos (completo)</SelectItem>
            <SelectItem value="fat">💰 Faturamento</SelectItem>
            <SelectItem value="mix">📦 Mix</SelectItem>
            <SelectItem value="margem">📊 Margem</SelectItem>
            <SelectItem value="hc">⏰ H. Corte</SelectItem>
          </SelectContent>
        </Select>
        {focusKPI === "all" && (
          <>
            <FilterSelect label="Faturamento" value={filterFat} onChange={setFilterFat} />
            <FilterSelect label="Mix" value={filterMix} onChange={setFilterMix} />
            <FilterSelect label="Margem" value={filterMargem} onChange={setFilterMargem} />
            <FilterSelect label="H.Corte" value={filterHC} onChange={setFilterHC} />
          </>
        )}
      </div>

      {/* Focus mode info */}
      {focusKPI !== "all" && (
        <div className="mb-4 p-2 rounded-md bg-muted/50 text-xs text-muted-foreground text-center">
          Exibindo apenas vendedores que <strong>não bateram</strong> a meta · Ordenado do mais distante ao mais próximo
        </div>
      )}

      {/* Cards */}
      <div className="space-y-3">
        {sorted.map((m) => {
          // Focus mode: single KPI card
          if (focusKPI !== "all") {
            const kpi = getFocusKPIData(m);
            if (!kpi) return null;
            const pct = safePct(kpi.realizado, kpi.meta);
            const pctClamped = Math.min(pct, 100);
            const falta = Math.max(kpi.meta - kpi.realizado, 0);

            return (
              <Card key={m.nome} className="p-4 border bg-card">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold text-sm text-foreground">{m.nome}</span>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-sm font-bold ${getTextColor(pct)}`}>{pct.toFixed(2)}%</span>
                    <XCircle className="h-4 w-4 text-destructive" />
                  </div>
                </div>
                <Progress value={pctClamped} className="h-3 mb-3" indicatorClassName={getProgressColor(pct)} />
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-md bg-muted/30">
                    <p className="text-xs text-muted-foreground">Realizado</p>
                    <p className="text-sm font-bold text-foreground">{kpi.format(kpi.realizado)}</p>
                  </div>
                  <div className="p-2 rounded-md bg-muted/30">
                    <p className="text-xs text-muted-foreground">Meta</p>
                    <p className="text-sm font-bold text-foreground">{kpi.format(kpi.meta)}</p>
                  </div>
                  <div className="p-2 rounded-md bg-destructive/10">
                    <p className="text-xs text-destructive">Falta</p>
                    <p className="text-sm font-bold text-destructive">{kpi.format(falta)}</p>
                  </div>
                </div>
              </Card>
            );
          }

          // Normal mode: all KPIs
          const kpis = buildKPIs(m);
          const avg = calcAvg(m);

          return (
            <Card key={m.nome} className="p-4 border bg-card">
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-sm text-foreground">{m.nome}</span>
                <Badge className={`${avg >= 90 ? "bg-green-100 text-green-700" : avg >= 50 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"} border-0`}>
                  Média: {avg.toFixed(2)}%
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {kpis.map((kpi) => {
                  const pct = safePct(kpi.realizado, kpi.meta);
                  const pctClamped = Math.min(pct, 100);
                  const hit = bateu(kpi.realizado, kpi.meta);

                  return (
                    <div key={kpi.key} className="space-y-1 p-2 rounded-md bg-muted/30">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground">{kpi.label}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`font-bold ${getTextColor(pct)}`}>{pct.toFixed(2)}%</span>
                          {hit ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> : <XCircle className="h-3.5 w-3.5 text-red-400" />}
                        </div>
                      </div>
                      <Progress value={pctClamped} className="h-2" indicatorClassName={getProgressColor(pct)} />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{kpi.format(kpi.realizado)}</span>
                        <span>Meta: {kpi.format(kpi.meta)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
        {sorted.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-8">
            {focusKPI !== "all" ? "Todos os vendedores bateram essa meta! 🎉" : "Nenhum vendedor encontrado."}
          </p>
        )}
      </div>
    </Card>
  );
};

export default VendedorPerformanceAnalysis;
