import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { KPICard } from "@/components/KPICard";
import { CommissionCard } from "@/components/CommissionCard";

import { BonificacaoCard } from "@/components/BonificacaoCard";
import { BonificacaoExtraCard } from "@/components/BonificacaoExtraCard";
import { MessageCard } from "@/components/MessageCard";
import { UserMetrics } from "@/data/mockData";
import { FaturamentoSuperCard } from "@/components/FaturamentoSuperCard";
import { fetchUserMetrics } from "@/services/googleSheets";
import { TrendingUp, Package, LogOut, Calendar, RefreshCw, Building2, Clock, PackageSearch, Receipt } from "lucide-react";
import SalesEvolutionChart from "@/components/SalesEvolutionChart";
import { PositivacaoCard } from "@/components/PositivacaoCard";
import { toast } from "sonner";

const Dashboard = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<string>("");
  const [selectedCD, setSelectedCD] = useState<string>("");
  const [metrics, setMetrics] = useState<UserMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  

  const loadMetrics = async (userName: string, cd: "pg") => {
    setLoading(true);
    try {
      const data = await fetchUserMetrics(userName, cd);
      
      if (data) {
        setMetrics(data);
      } else {
        toast.error("Dados não encontrados na planilha para este usuário");
      }
    } catch (error) {
      console.error("Erro ao carregar métricas:", error);
      toast.error("Erro ao carregar dados da planilha");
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
    loadMetrics(user, cd as "pg");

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

  const handleRefresh = () => {
    const cd = sessionStorage.getItem("selectedCD");
    if (currentUser && cd) {
      loadMetrics(currentUser, cd as "pg");
      toast.success("Dados atualizados");
    }
  };

  if (loading || !metrics) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando dados da planilha...</p>
        </div>
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatPercentage = (value: number) =>
    `${new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)}%`;

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const dateStr = yesterday.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="w-full sm:w-auto">
              <h1 className="text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl font-bold text-foreground leading-tight break-words">
                Dashboard: {currentUser} - CD {selectedCD}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                CD: {selectedCD}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto justify-end">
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
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 lg:mb-8 flex items-start gap-2 sm:gap-3">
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

        {/* Minha Evolução - Topo */}
        {metrics.historicoMensal && metrics.historicoMensal.length > 0 && (
          <div className="mb-3 sm:mb-4 lg:mb-6">
            <SalesEvolutionChart data={metrics.historicoMensal} />
          </div>
        )}

        {/* Message Card - Aparece sempre que houver mensagem, com estilo dinâmico */}
        {metrics.mensagem && (() => {
          const faturamentoPercentage = (metrics.faturamento / metrics.meta_faturamento) * 100;
          const isPerformanceGood = faturamentoPercentage >= 50;
          
          return (
            <MessageCard 
              mensagem={metrics.mensagem} 
              isPerformanceGood={isPerformanceGood}
            />
          );
        })()}

        {/* Featured Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 lg:gap-6 mb-3 sm:mb-4 lg:mb-6">
          <CommissionCard value={metrics.comissao} />
          <BonificacaoCard value={metrics.bonificacao} />
          <BonificacaoExtraCard value={metrics.bonificacao_extra} />
        </div>

        {/* Super Card Faturamento Gamificado */}
        <div className="mb-3 sm:mb-4 lg:mb-6">
          <FaturamentoSuperCard
            faturamento={metrics.faturamento}
            metaFaturamento={metrics.meta_faturamento}
            metaSemana1={metrics.meta_semana1}
            metaSemana2={metrics.meta_semana2}
            metaSemana3={metrics.meta_semana3}
            metaSemana4={metrics.meta_semana4}
            metaSemana5={metrics.meta_semana5}
            realizadoSemana1={metrics.realizado_semana1}
            realizadoSemana2={metrics.realizado_semana2}
            realizadoSemana3={metrics.realizado_semana3}
            realizadoSemana4={metrics.realizado_semana4}
            realizadoSemana5={metrics.realizado_semana5}
          />
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 lg:gap-6">
          <KPICard
            title="Margem de Venda"
            current={metrics.margem}
            target={metrics.meta_margem}
            formatValue={formatPercentage}
            formatType="percentage"
            icon={<TrendingUp className="w-8 h-8" />}
            enablePulseAlert={true}
            showDailyRhythm={false}
          />
          <KPICard
            title="Horário de Corte"
            current={metrics.horario_corte}
            target={80}
            formatValue={formatPercentage}
            formatType="percentage"
            icon={<Clock className="w-8 h-8" />}
            enablePulseAlert={true}
            showDailyRhythm={false}
          />
          <KPICard
            title="Mix de Produtos"
            current={metrics.mix}
            target={metrics.meta_mix}
            formatValue={(v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}
            formatType="number"
            icon={<Package className="w-8 h-8" />}
            enablePulseAlert={true}
          />
          <PositivacaoCard value={metrics.positivacao} />
        </div>

        {/* Footer Note */}
        <div className="mt-4 sm:mt-6 lg:mt-8 text-center">
          <p className="text-xs text-muted-foreground">
            Dados sincronizados em tempo real com Google Sheets
          </p>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
