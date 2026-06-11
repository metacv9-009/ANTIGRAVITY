import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PerformanceKanban } from "@/components/manager/PerformanceKanban";
import { PerformancePieChart } from "@/components/manager/PerformancePieChart";
import { TeamDetailsList } from "@/components/manager/TeamDetailsList";
import { VendedorDetailModal } from "@/components/manager/VendedorDetailModal";
import { AlertNotification } from "@/components/manager/AlertNotification";
import { getManagerTeam, getTeamPrefix, isBackOfficeManager, isMasterUser } from "@/data/managers";
import { BackOfficeConsolidated } from "@/components/manager/BackOfficeConsolidated";
import { WeeklyAppraisalPanel } from "@/components/manager/WeeklyAppraisalPanel";
import { fetchTeamMetrics, fetchUserMetrics, fetchAllMetrics } from "@/services/googleSheets";
import { VendedorPerformance, processTeamPerformance } from "@/utils/performanceCalculations";
import { UserMetrics, MonthlyData } from "@/data/mockData";
import { LogOut, RefreshCw, Building2, Calendar, Users, User, PackageSearch, Receipt } from "lucide-react";
import SalesEvolutionChart from "@/components/SalesEvolutionChart";
import { FaturamentoSuperCard } from "@/components/FaturamentoSuperCard";
import { toast } from "sonner";
import { useLastAccess } from "@/hooks/useLastAccess";
import grupoAlperLogo from "@/assets/grupo-alper-oficial.png.asset.json";

// Import individual dashboard cards
import { CommissionCard } from "@/components/CommissionCard";

import { BonificacaoCard } from "@/components/BonificacaoCard";
import { BonificacaoExtraCard } from "@/components/BonificacaoExtraCard";
import { KPICard } from "@/components/KPICard";
import { MessageCard } from "@/components/MessageCard";

const ManagerDashboard = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<string>("");
  const [selectedCD, setSelectedCD] = useState<string>("");
  const [performances, setPerformances] = useState<VendedorPerformance[]>([]);
  const [personalMetrics, setPersonalMetrics] = useState<UserMetrics | null>(null);
  const [allTeamMetrics, setAllTeamMetrics] = useState<UserMetrics[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedVendedor, setSelectedVendedor] = useState<VendedorPerformance | null>(null);
  
  const { lastAccessMap, refetch: refetchAccess } = useLastAccess();
  const loadTeamData = async (managerName: string, cd: "pg") => {
    setLoading(true);
    try {
      let teamMetrics: UserMetrics[];
      
      if (isBackOfficeManager(managerName)) {
        // Back Office managers: fetch ALL metrics, then filter
        const allMetrics = await fetchAllMetrics(cd);
        const anaTeam = getManagerTeam("Ana");
        
        if (managerName === "Ana") {
          teamMetrics = allMetrics.filter(m => anaTeam.includes(m.nome));
        } else {
          // Hudson (or any other back office): all sellers EXCEPT Ana's team
          teamMetrics = allMetrics.filter(m => !anaTeam.includes(m.nome));
        }
      } else {
        const team = getManagerTeam(managerName);
        if (team.length === 0) {
          toast.error("Equipe não encontrada para este gerente");
          setLoading(false);
          return;
        }
        teamMetrics = await fetchTeamMetrics(team, cd);
      }

      // Fetch personal metrics in parallel (won't exist for back office, but try anyway)
      const managerMetrics = await fetchUserMetrics(managerName, cd);

      const processedPerformances = processTeamPerformance(teamMetrics);
      setPerformances(processedPerformances);
      setAllTeamMetrics(teamMetrics);
      setPersonalMetrics(managerMetrics);

      if (processedPerformances.length === 0) {
        toast.warning("Nenhum dado encontrado para a equipe na planilha");
      }
    } catch (error) {
      console.error("Erro ao carregar dados da equipe:", error);
      toast.error("Erro ao carregar dados da equipe");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = sessionStorage.getItem("currentUser");
    const cd = sessionStorage.getItem("selectedCD");

    if (!user || !cd) {
      navigate("/cd-selection");
      return;
    }

    setCurrentUser(user);
    setSelectedCD("Praia Grande (PG)");
    loadTeamData(user, cd as "pg");

  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.removeItem("currentUser");
    sessionStorage.removeItem("selectedCD");
    toast.success("Logout realizado com sucesso");
    navigate("/");
  };

  const handleBackToCD = () => {
    navigate("/cd-selection");
  };

  const handleRefresh = async () => {
    const cd = sessionStorage.getItem("selectedCD");
    if (currentUser && cd) {
      await Promise.all([
        loadTeamData(currentUser, cd as "pg"),
        refetchAccess()
      ]);
      toast.success("Dados atualizados");
    }
  };

  const handleVendedorClick = (vendedor: VendedorPerformance) => {
    setSelectedVendedor(vendedor);
  };

  const handleCloseModal = () => {
    setSelectedVendedor(null);
  };

  // Agregar histórico mensal da equipe
  const teamMonthlyData = useMemo<MonthlyData[]>(() => {
    const monthMap = new Map<string, { valor: number; meta: number }>();
    performances.forEach(p => {
      p.metrics.historicoMensal?.forEach(m => {
        const existing = monthMap.get(m.mes) || { valor: 0, meta: 0 };
        existing.valor += m.valor;
        existing.meta += (m.meta || 0);
        monthMap.set(m.mes, existing);
      });
    });
    return Array.from(monthMap.entries()).map(([mes, data]) => ({
      mes,
      valor: data.valor,
      meta: data.meta || undefined,
    }));
  }, [performances]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando dados da equipe...</p>
        </div>
      </div>
    );
  }

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const dateStr = yesterday.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  // Obter a sigla da equipe do gerente
  const teamPrefix = getTeamPrefix(currentUser);

  // Calcular métricas agregadas
  const totalFaturamento = performances.reduce((sum, p) => sum + p.metrics.faturamento, 0);
  const totalMeta = performances.reduce((sum, p) => sum + p.metrics.meta_faturamento, 0);
  const percentualGeral = totalMeta > 0 ? (totalFaturamento / totalMeta) * 100 : 0;

  // Filtrar vendedores críticos (abaixo de 70%)
  const criticalVendedores = performances.filter(p => p.categoria === 'urgente');

  const formatCurrency = (value: number) => {
    return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="w-full sm:w-auto">
              <div className="flex items-center gap-2">
                <img src={grupoAlperLogo.url} alt="Grupo Alper" className="h-9 w-auto rounded bg-background p-1" />
                <Users className="w-5 h-5 text-primary" />
                <h1 className="text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl font-bold text-foreground leading-tight">
                  Painel do Gerente: Equipe {teamPrefix}
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                {currentUser} - CD: {selectedCD}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto justify-end">
              <AlertNotification criticalVendedores={criticalVendedores} />
              <Button variant="outline" size="sm" onClick={() => navigate("/estoque")} className="flex-1 sm:flex-none animate-heartbeat-green border-green-500 bg-green-500/10 text-green-700 hover:bg-green-500/20">
                <PackageSearch className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Estoque</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate("/demonstrativo")} className="flex-1 sm:flex-none border-amber-500 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20">
                <Receipt className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Demonstrativo</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleBackToCD} className="flex-1 sm:flex-none">
                <Building2 className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Trocar CD</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleRefresh} className="flex-1 sm:flex-none">
                <RefreshCw className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Atualizar</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleLogout} className="flex-1 sm:flex-none">
                <LogOut className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Sair</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 max-w-7xl">
        {/* Data Reference Notice */}
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 flex items-start gap-2 sm:gap-3">
          <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs sm:text-sm font-medium text-foreground">
              Dados atualizados até: {dateStr}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Consolidado até o dia anterior.
            </p>
          </div>
        </div>

        {/* Tabs for switching between Personal and Team view */}
        <Tabs defaultValue="equipe" className="w-full">
          <TabsList className="mb-6 grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="minha-performance" className="flex items-center gap-2">
              <User className="w-4 h-4" />
              {isBackOfficeManager(currentUser) ? (
                <>
                  <span className="hidden sm:inline">Consolidado da Equipe</span>
                  <span className="sm:hidden">Consolidado</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">Minha Performance</span>
                  <span className="sm:hidden">Meus Dados</span>
                </>
              )}
            </TabsTrigger>
            <TabsTrigger value="equipe" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Gestão da Equipe {teamPrefix}</span>
              <span className="sm:hidden">Equipe</span>
            </TabsTrigger>
          </TabsList>

          {/* Personal Performance Tab */}
          <TabsContent value="minha-performance">
            {isBackOfficeManager(currentUser) ? (
              <BackOfficeConsolidated performances={performances} />
            ) : personalMetrics ? (
              <div className="space-y-6">
                {/* Gráfico de Evolução Pessoal */}
                {personalMetrics.historicoMensal && personalMetrics.historicoMensal.length > 0 && (
                  <SalesEvolutionChart data={personalMetrics.historicoMensal} title="Minha Evolução" />
                )}

                {/* Message Card */}
                {personalMetrics.mensagem && (() => {
                  const faturamentoPercentage = personalMetrics.meta_faturamento > 0
                    ? (personalMetrics.faturamento / personalMetrics.meta_faturamento) * 100
                    : 0;
                  const isPerformanceGood = faturamentoPercentage >= 50;
                  return (
                    <MessageCard 
                      mensagem={personalMetrics.mensagem} 
                      isPerformanceGood={isPerformanceGood}
                    />
                  );
                })()}

                {/* Commission Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <CommissionCard value={personalMetrics.comissao} />
                </div>

                {/* Bonificacao Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <BonificacaoCard value={personalMetrics.bonificacao} />
                  <BonificacaoExtraCard value={personalMetrics.bonificacao_extra} />
                </div>

                {/* KPI Cards */}
                {/* Super Card de Faturamento com Missões Semanais */}
                <FaturamentoSuperCard
                  faturamento={personalMetrics.faturamento}
                  metaFaturamento={personalMetrics.meta_faturamento}
                  metaSemana1={personalMetrics.meta_semana1 || 0}
                  metaSemana2={personalMetrics.meta_semana2 || 0}
                  metaSemana3={personalMetrics.meta_semana3 || 0}
                  metaSemana4={personalMetrics.meta_semana4 || 0}
                  metaSemana5={personalMetrics.meta_semana5 || 0}
                  realizadoSemana1={personalMetrics.realizado_semana1 || 0}
                  realizadoSemana2={personalMetrics.realizado_semana2 || 0}
                  realizadoSemana3={personalMetrics.realizado_semana3 || 0}
                  realizadoSemana4={personalMetrics.realizado_semana4 || 0}
                  realizadoSemana5={personalMetrics.realizado_semana5 || 0}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <KPICard title="Margem" current={personalMetrics.margem} target={personalMetrics.meta_margem} formatValue={formatCurrency} formatType="percentage" showDailyRhythm={false} />
                  <KPICard title="Horário de Corte" current={personalMetrics.horario_corte} target={80} formatType="percentage" showDailyRhythm={false} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <KPICard title="Mix de Produtos" current={personalMetrics.mix} target={personalMetrics.meta_mix} formatType="number" />
                  <KPICard title="Positivação" current={personalMetrics.positivacao} target={personalMetrics.meta_positivacao} formatType="number" />
                </div>
              </div>
            ) : (
              <Card className="p-6 text-center">
                <p className="text-muted-foreground">
                  Dados pessoais não encontrados na planilha.
                </p>
              </Card>
            )}
          </TabsContent>

          {/* Team Management Tab */}
          <TabsContent value="equipe">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <Card className="p-4">
                <p className="text-sm text-muted-foreground">Vendedores na Equipe</p>
                <p className="text-2xl font-bold text-foreground">{performances.length}</p>
              </Card>
              <Card className="p-4">
                <p className="text-sm text-muted-foreground">Faturamento Total</p>
                <p className="text-2xl font-bold text-foreground">
                  R$ {totalFaturamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-sm text-muted-foreground">% Atingimento Geral</p>
                <p className={`text-2xl font-bold ${
                  percentualGeral >= 100 ? 'text-green-600' : 
                  percentualGeral >= 70 ? 'text-amber-600' : 'text-red-600'
                }`}>
                  {percentualGeral.toFixed(1)}%
                </p>
              </Card>
            </div>

            {/* Gráfico de Evolução da Equipe */}
            {teamMonthlyData.length > 0 && (
              <div className="mb-6">
                <SalesEvolutionChart data={teamMonthlyData} title={`Evolução da Equipe ${teamPrefix}`} />
              </div>
            )}

            {/* Appraisal Panel - visible to masters and back office */}
            {(isMasterUser(currentUser) || isBackOfficeManager(currentUser)) && (
              <div className="mb-6">
                <WeeklyAppraisalPanel allMetrics={allTeamMetrics} />
              </div>
            )}

            {/* Kanban Section */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-4">Kanban de Performance</h2>
              <PerformanceKanban 
                performances={performances} 
                lastAccessMap={lastAccessMap}
                onVendedorClick={handleVendedorClick}
              />
            </div>

            {/* Charts and Details Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <PerformancePieChart performances={performances} />
              <TeamDetailsList 
                performances={performances}
                lastAccessMap={lastAccessMap}
                onVendedorClick={handleVendedorClick}
              />
            </div>
          </TabsContent>
        </Tabs>

        {/* Footer Note */}
        <div className="mt-6 text-center">
          <p className="text-xs text-muted-foreground">
            Dados sincronizados em tempo real com Google Sheets
          </p>
        </div>
      </main>

      {/* Vendedor Detail Modal */}
      <VendedorDetailModal
        vendedor={selectedVendedor}
        isOpen={!!selectedVendedor}
        onClose={handleCloseModal}
      />
    </div>
  );
};

export default ManagerDashboard;
