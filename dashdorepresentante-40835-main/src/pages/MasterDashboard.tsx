import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  RefreshCw, 
  LogOut, 
  DollarSign, 
  Target, 
  Users, 
  Package,
  TrendingUp,
  Award,
  BarChart3,
  Building2,
  Clock,
  FileText,
  ExternalLink,
  Receipt
} from "lucide-react";
import { fetchAllMetrics, fetchGlobalMonthlyRevenue, GlobalMonthlyData, fetchSummaryRow, SummaryData } from "@/services/googleSheets";
import { UserMetrics } from "@/data/mockData";
import GlobalKPICard from "@/components/master/GlobalKPICard";
import FaturamentoHeroCard from "@/components/master/FaturamentoHeroCard";
import RankingList from "@/components/master/RankingList";
import VendedorDataTable from "@/components/master/VendedorDataTable";
import AccessLogsTable from "@/components/master/AccessLogsTable";
import GlobalTrendAnalysis from "@/components/master/GlobalTrendAnalysis";
import PerformancePipeline from "@/components/master/PerformancePipeline";
import VendedorPerformanceAnalysis from "@/components/master/VendedorPerformanceAnalysis";
import grupoAlperLogo from "@/assets/grupo-alper-oficial.png.asset.json";
import { useLastAccess } from "@/hooks/useLastAccess";

const MasterDashboard = () => {
  const navigate = useNavigate();
  const [allMetrics, setAllMetrics] = useState<UserMetrics[]>([]);
  const [globalMonthly, setGlobalMonthly] = useState<GlobalMonthlyData | null>(null);
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedVendedor, setSelectedVendedor] = useState<string>("");
  const { lastAccessMap, refetch: refetchAccess } = useLastAccess();
  
  const currentUser = sessionStorage.getItem("currentUser");
  const selectedCD = sessionStorage.getItem("selectedCD") as "pg" | null;

  useEffect(() => {
    if (!currentUser || !selectedCD) {
      navigate("/");
      return;
    }
    loadData();
  }, [currentUser, selectedCD, navigate]);

  const loadData = async () => {
    if (!selectedCD) return;
    
    try {
      setIsLoading(true);
      const [data, monthly, summary] = await Promise.all([
        fetchAllMetrics(selectedCD),
        fetchGlobalMonthlyRevenue(selectedCD),
        fetchSummaryRow(selectedCD),
      ]);
      setAllMetrics(data);
      setGlobalMonthly(monthly);
      setSummaryData(summary);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      toast.error("Erro ao carregar dados da planilha");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadData(), refetchAccess()]);
    setIsRefreshing(false);
    toast.success("Dados atualizados!");
  };

  const handleLogout = () => {
    sessionStorage.removeItem("currentUser");
    sessionStorage.removeItem("selectedCD");
    toast.success("Logout realizado com sucesso");
    navigate("/");
  };

  const handleChangeCD = () => {
    sessionStorage.removeItem("selectedCD");
    navigate("/cd-selection");
  };

  // Cálculos dos KPIs globais
  const globalKPIs = useMemo(() => {
    const META_GLOBAL_FATURAMENTO = 9794761;

    const avgHorarioCorte = allMetrics.length > 0
      ? allMetrics.reduce((acc, m) => acc + (m.horario_corte || 0), 0) / allMetrics.length
      : 0;

    if (summaryData) {
      const atingimentoGlobal = (summaryData.faturamentoTotal / META_GLOBAL_FATURAMENTO) * 100;
      return {
        faturamentoTotal: summaryData.faturamentoTotal,
        metaGlobal: META_GLOBAL_FATURAMENTO,
        atingimentoGlobal,
        margemMedia: summaryData.margemMedia,
        totalPositivacao: summaryData.totalPositivacao,
        totalMix: summaryData.totalMix,
        avgHorarioCorte,
      };
    }

    return {
      faturamentoTotal: 0,
      metaGlobal: META_GLOBAL_FATURAMENTO,
      atingimentoGlobal: 0,
      margemMedia: 0,
      totalPositivacao: 0,
      totalMix: 0,
      avgHorarioCorte,
    };
  }, [summaryData, allMetrics]);

  // KPIs para vendedor individual selecionado
  const vendedorKPIs = useMemo(() => {
    if (!selectedVendedor) return null;
    const v = allMetrics.find((m) => m.nome === selectedVendedor);
    if (!v) return null;
    return {
      faturamentoTotal: v.faturamento,
      metaGlobal: v.meta_faturamento,
      margemMedia: v.margem,
      totalMix: v.mix,
      avgHorarioCorte: v.horario_corte || 0,
      metaMix: v.meta_mix,
      metaMargem: v.meta_margem,
    };
  }, [selectedVendedor, allMetrics]);

  // Rankings Top 5
  const rankings = useMemo(() => {
    const topFaturamento = [...allMetrics]
      .sort((a, b) => b.faturamento - a.faturamento)
      .slice(0, 5)
      .map((m) => ({
        nome: m.nome,
        value: m.faturamento,
        formatted: new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(m.faturamento),
      }));

    const topMargem = [...allMetrics]
      .sort((a, b) => b.margem - a.margem)
      .slice(0, 5)
      .map((m) => ({
        nome: m.nome,
        value: m.margem,
        formatted: `${m.margem.toFixed(2)}%`,
      }));

    const topMix = [...allMetrics]
      .sort((a, b) => b.mix - a.mix)
      .slice(0, 5)
      .map((m) => ({
        nome: m.nome,
        value: m.mix,
        formatted: m.mix.toString(),
      }));

    const topPositivacao = [...allMetrics]
      .sort((a, b) => b.positivacao - a.positivacao)
      .slice(0, 5)
      .map((m) => ({
        nome: m.nome,
        value: m.positivacao,
        formatted: m.positivacao.toString(),
      }));

    return { topFaturamento, topMargem, topMix, topPositivacao };
  }, [allMetrics]);

  const formatFullCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatWithDotSeparator = (value: number) => {
    return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  const cdName = "Praia Grande";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4 md:p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-20 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <Card className="p-4 md:p-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={grupoAlperLogo.url}
                alt="Grupo Alper"
                className="h-12 w-auto"
              />
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                  <BarChart3 className="h-6 w-6 text-primary" />
                  Painel Gerência Comercial
                </h1>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Building2 className="h-4 w-4" />
                  CD {cdName} • {allMetrics.length} vendedores
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/estoque")}
                className="animate-heartbeat-green border-green-500 bg-green-500/10 text-green-700 hover:bg-green-500/20"
              >
                <Package className="h-4 w-4 mr-2" />
                Estoque
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/demonstrativo")}
                className="border-amber-500 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20"
              >
                <Receipt className="h-4 w-4 mr-2" />
                Demonstrativo
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleChangeCD}
              >
                Trocar CD
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </Card>

        {/* Atalhos Externos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href="https://diretoriagrupoalper.lovable.app"
            target="_blank"
            rel="noopener noreferrer"
            className="group"
          >
            <Card className="p-5 hover:shadow-elevated hover:border-primary/40 transition-all cursor-pointer bg-card">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    Budget Executivo
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                  </h3>
                  <p className="text-xs text-muted-foreground">Painel da Diretoria</p>
                </div>
              </div>
            </Card>
          </a>

          <a
            href="https://fiscalalper.lovable.app/login"
            target="_blank"
            rel="noopener noreferrer"
            className="group"
          >
            <Card className="p-5 hover:shadow-elevated hover:border-primary/40 transition-all cursor-pointer bg-card">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-amber-500/10 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    Fiscal Manager
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                  </h3>
                  <p className="text-xs text-muted-foreground">Gestão Fiscal Alper</p>
                </div>
              </div>
            </Card>
          </a>
        </div>

        {/* Seção 1: O Pulso da Empresa / Vendedor */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            📊 {selectedVendedor ? `O Pulso do Vendedor: ${selectedVendedor}` : 'O Pulso da Empresa'}
          </h2>
          <div className="mb-4">
            <FaturamentoHeroCard
              realizado={vendedorKPIs ? vendedorKPIs.faturamentoTotal : globalKPIs.faturamentoTotal}
              meta={vendedorKPIs ? vendedorKPIs.metaGlobal : 9794761}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <GlobalKPICard
              title="Mix"
              realizado={vendedorKPIs ? vendedorKPIs.totalMix : globalKPIs.totalMix}
              meta={vendedorKPIs ? vendedorKPIs.metaMix : 2530}
              format={(v) => Math.round(v).toLocaleString('pt-BR')}
              icon={Package}
              iconColor="text-orange-600"
            />
            <GlobalKPICard
              title="Markup"
              realizado={vendedorKPIs ? vendedorKPIs.margemMedia : globalKPIs.margemMedia}
              meta={vendedorKPIs ? vendedorKPIs.metaMargem : 41}
              format={(v) => `${v.toFixed(2)}%`}
              icon={TrendingUp}
              iconColor="text-blue-600"
            />
            <GlobalKPICard
              title="Horário Corte"
              realizado={vendedorKPIs ? vendedorKPIs.avgHorarioCorte : globalKPIs.avgHorarioCorte}
              meta={80}
              format={(v) => `${v.toFixed(2)}%`}
              icon={Users}
              iconColor="text-purple-600"
            />
            {/* PMR - Apenas informativo, sem meta */}
            <Card className="bg-card border-border">
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-full bg-primary/10 text-amber-600 shrink-0">
                    <Clock className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">PMR (Prazo Médio)</span>
                </div>
                <p className="text-2xl font-bold text-foreground mt-3">22,06</p>
                <p className="text-xs text-muted-foreground mt-1">dias</p>
              </div>
            </Card>
          </div>

          {globalMonthly && globalMonthly.data.length > 0 && (
            <div className="mt-6">
              <GlobalTrendAnalysis
                allMetrics={allMetrics}
                globalMonthly={globalMonthly.data}
                targetRevenue={vendedorKPIs ? vendedorKPIs.metaGlobal : globalKPIs.metaGlobal}
                currentRevenue={vendedorKPIs ? vendedorKPIs.faturamentoTotal : globalKPIs.faturamentoTotal}
                selectedVendedor={selectedVendedor}
                onVendedorChange={setSelectedVendedor}
              />
            </div>
          )}
        </div>

        {/* Seção 2: Rankings (Podium) */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            🏆 O Podium - Top 5 Performance
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <RankingList
              title="Top Faturamento"
              icon={Award}
              items={rankings.topFaturamento}
              iconColor="text-yellow-600"
            />
            <RankingList
              title="Top Margem"
              icon={TrendingUp}
              items={rankings.topMargem}
              iconColor="text-green-600"
            />
            <RankingList
              title="Top Mix"
              icon={Package}
              items={rankings.topMix}
              iconColor="text-orange-600"
            />
            <RankingList
              title="Top Positivação"
              icon={Users}
              items={rankings.topPositivacao}
              iconColor="text-purple-600"
            />
          </div>
        </div>

        {/* Seção 3: Tabela Completa */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            📋 Matriz de Controle
          </h2>
          <VendedorDataTable data={allMetrics} lastAccessMap={lastAccessMap} />
        </div>

        {/* Seção 3.5: Análise Individual */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            🔍 Análise Individual de Performance
          </h2>
          <VendedorPerformanceAnalysis data={allMetrics} />
        </div>

        {/* Seção 4: Pipeline de Performance */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            🚀 Pipeline de Performance
          </h2>
          <PerformancePipeline data={allMetrics} lastAccessMap={lastAccessMap} />
        </div>

        {/* Seção 4: Auditoria de Acessos */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            🕵️ Auditoria de Acessos
          </h2>
          <AccessLogsTable />
        </div>
      </div>
    </div>
  );
};

export default MasterDashboard;
