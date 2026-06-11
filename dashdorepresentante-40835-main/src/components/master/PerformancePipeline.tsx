import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { 
  User, 
  AlertTriangle, 
  AlertCircle, 
  CheckCircle2, 
  Star 
} from "lucide-react";
import { UserMetrics } from "@/data/mockData";
import { getRemainingBusinessDays, getElapsedBusinessDays } from "@/utils/businessDays";

interface LastAccessMap {
  [key: string]: string | undefined;
}

interface PerformancePipelineProps {
  data: UserMetrics[];
  lastAccessMap: LastAccessMap;
}

type PipelineCategory = 'critica' | 'atencao' | 'batida' | 'superacao';

const categorizeByRevenue = (metrics: UserMetrics): PipelineCategory => {
  const percentage = metrics.meta_faturamento > 0 
    ? (metrics.faturamento / metrics.meta_faturamento) * 100 
    : 0;
  
  if (percentage > 120) return 'superacao';
  if (percentage >= 100) return 'batida';
  if (percentage >= 70) return 'atencao';
  return 'critica';
};

const formatCurrency = (value: number): string => {
  if (value >= 1000000) return `R$ ${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `R$ ${(value / 1000).toFixed(0)}k`;
  return `R$ ${value.toFixed(0)}`;
};

interface VendedorSuperCardProps {
  vendedor: UserMetrics;
  lastAccess?: string;
}

const VendedorSuperCard = ({ vendedor, lastAccess }: VendedorSuperCardProps) => {
  const percentage = vendedor.meta_faturamento > 0 
    ? (vendedor.faturamento / vendedor.meta_faturamento) * 100 
    : 0;
  const falta = Math.max(vendedor.meta_faturamento - vendedor.faturamento, 0);
  
  const elapsedDays = getElapsedBusinessDays(new Date());
  const remainingDays = getRemainingBusinessDays(new Date());
  
  const projecao = elapsedDays > 0 && remainingDays > 0
    ? vendedor.faturamento + ((vendedor.faturamento / elapsedDays) * remainingDays)
    : vendedor.faturamento;
  
  // Status dos mini-KPIs
  const miniKPIs = [
    { 
      icon: '📦', 
      label: 'Mix', 
      value: vendedor.mix, 
      target: vendedor.meta_mix,
      display: vendedor.mix.toString()
    },
    { 
      icon: '💰', 
      label: 'Margem', 
      value: vendedor.margem, 
      target: vendedor.meta_margem,
      display: `${vendedor.margem.toFixed(1)}%`
    },
    { 
      icon: '📍', 
      label: 'Posit.', 
      value: vendedor.positivacao, 
      target: vendedor.meta_positivacao,
      display: vendedor.positivacao.toString()
    },
    { 
      icon: '⏰', 
      label: 'H.Corte', 
      value: vendedor.horario_corte, 
      target: 80,
      display: `${vendedor.horario_corte.toFixed(0)}%`
    },
  ];

  // Formatar último acesso
  const getLastAccessInfo = () => {
    if (!lastAccess) {
      return { text: 'Nunca', className: 'text-muted-foreground border-muted' };
    }
    
    const accessDate = new Date(lastAccess);
    const now = new Date();
    const diffMs = now.getTime() - accessDate.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffHours < 1) {
      return { text: 'Online', className: 'text-green-600 border-green-300 bg-green-50 dark:bg-green-900/20' };
    }
    if (diffHours < 24) {
      return { text: 'Hoje', className: 'text-blue-600 border-blue-300 bg-blue-50 dark:bg-blue-900/20' };
    }
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) {
      return { text: 'Ontem', className: 'text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-900/20' };
    }
    if (diffDays <= 7) {
      return { text: `${diffDays}d`, className: 'text-orange-600 border-orange-300 bg-orange-50 dark:bg-orange-900/20' };
    }
    return { text: `${diffDays}d`, className: 'text-red-600 border-red-300 bg-red-50 dark:bg-red-900/20' };
  };

  const accessInfo = getLastAccessInfo();
  
  return (
    <Card className="p-3 hover:shadow-lg transition-shadow border-l-4 border-l-primary/30">
      {/* CABEÇALHO */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4 text-primary" />
          </div>
          <span className="font-medium text-sm truncate" title={vendedor.nome}>
            {vendedor.nome.length > 18 ? `${vendedor.nome.substring(0, 18)}...` : vendedor.nome}
          </span>
        </div>
        <Badge variant="outline" className={cn("text-xs px-1.5 py-0.5 flex-shrink-0", accessInfo.className)}>
          {accessInfo.text}
        </Badge>
      </div>
      
      {/* CORPO PRINCIPAL - FATURAMENTO */}
      <div className="mb-3">
        <div className="flex items-center gap-2 mb-1">
          <Progress 
            value={Math.min(percentage, 100)} 
            className="h-2.5 flex-1" 
            indicatorClassName={cn(
              percentage >= 100 ? "bg-green-500" :
              percentage >= 70 ? "bg-amber-500" : "bg-red-500"
            )}
          />
          <span className="text-xs font-bold min-w-[40px] text-right">
            {percentage.toFixed(0)}%
          </span>
        </div>
        
        <div className="space-y-0.5 mt-2">
          <p className="text-sm flex items-center gap-1">
            <span>💰</span>
            <span className="font-semibold text-green-600 dark:text-green-400">
              {formatCurrency(vendedor.faturamento)}
            </span>
          </p>
          {falta > 0 && (
            <p className="text-sm flex items-center gap-1">
              <span>🎯</span>
              <span className="text-red-500 dark:text-red-400">
                Falta: {formatCurrency(falta)}
              </span>
            </p>
          )}
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <span>📈</span>
            <span>Projeção: {formatCurrency(projecao)}</span>
          </p>
        </div>
      </div>
      
      {/* RODAPÉ - MINI KPIs */}
      <div className="grid grid-cols-4 gap-1 pt-2 border-t">
        {miniKPIs.map(kpi => {
          const isOk = kpi.value >= kpi.target;
          return (
            <div key={kpi.label} className="text-center">
              <span className="text-xs block">{kpi.icon}</span>
              <p className="text-xs font-medium leading-tight">{kpi.display}</p>
              <span className="text-xs">
                {isOk ? '🟢' : '🔴'}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

interface PipelineColumnProps {
  title: string;
  subtitle: string;
  items: UserMetrics[];
  colorClass: string;
  bgClass: string;
  borderClass: string;
  icon: React.ReactNode;
  lastAccessMap: LastAccessMap;
}

const PipelineColumn = ({ 
  title, 
  subtitle,
  items, 
  colorClass, 
  bgClass,
  borderClass,
  icon, 
  lastAccessMap 
}: PipelineColumnProps) => (
  <div className={cn("flex flex-col min-w-[280px] max-w-[320px] rounded-lg border", borderClass)}>
    {/* Header da Coluna */}
    <div className={cn("flex items-center gap-2 p-3 rounded-t-lg", bgClass)}>
      {icon}
      <div className="flex-1">
        <h3 className={cn("font-semibold text-sm", colorClass)}>{title}</h3>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <span className={cn(
        "text-sm font-bold px-2.5 py-1 rounded-full",
        bgClass,
        colorClass
      )}>
        {items.length}
      </span>
    </div>
    
    {/* Cards */}
    <ScrollArea className="flex-1 max-h-[520px]">
      <div className="p-2 space-y-3">
        {items.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            Nenhum vendedor
          </p>
        ) : (
          items.map(vendedor => (
            <VendedorSuperCard 
              key={vendedor.nome}
              vendedor={vendedor}
              lastAccess={lastAccessMap[vendedor.nome]}
            />
          ))
        )}
      </div>
    </ScrollArea>
  </div>
);

const PerformancePipeline = ({ data, lastAccessMap }: PerformancePipelineProps) => {
  const groupedData = useMemo(() => {
    const groups: Record<PipelineCategory, UserMetrics[]> = {
      critica: [],
      atencao: [],
      batida: [],
      superacao: [],
    };

    data.forEach(m => {
      const category = categorizeByRevenue(m);
      groups[category].push(m);
    });

    // Ordenar cada grupo por % atingimento (menor para maior em crítica/atenção, maior para menor em batida/superação)
    groups.critica.sort((a, b) => 
      (a.faturamento / a.meta_faturamento) - (b.faturamento / b.meta_faturamento)
    );
    groups.atencao.sort((a, b) => 
      (a.faturamento / a.meta_faturamento) - (b.faturamento / b.meta_faturamento)
    );
    groups.batida.sort((a, b) => 
      (b.faturamento / b.meta_faturamento) - (a.faturamento / a.meta_faturamento)
    );
    groups.superacao.sort((a, b) => 
      (b.faturamento / b.meta_faturamento) - (a.faturamento / a.meta_faturamento)
    );

    return groups;
  }, [data]);

  const columns = [
    {
      key: 'critica' as PipelineCategory,
      title: '🚨 Zona Crítica',
      subtitle: '< 70% da meta',
      colorClass: 'text-red-700 dark:text-red-400',
      bgClass: 'bg-red-100 dark:bg-red-900/30',
      borderClass: 'border-red-200 dark:border-red-800',
      icon: <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
    },
    {
      key: 'atencao' as PipelineCategory,
      title: '⚠️ Atenção',
      subtitle: '70% - 99%',
      colorClass: 'text-amber-700 dark:text-amber-400',
      bgClass: 'bg-amber-100 dark:bg-amber-900/30',
      borderClass: 'border-amber-200 dark:border-amber-800',
      icon: <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
    },
    {
      key: 'batida' as PipelineCategory,
      title: '✅ Meta Batida',
      subtitle: '≥ 100%',
      colorClass: 'text-green-700 dark:text-green-400',
      bgClass: 'bg-green-100 dark:bg-green-900/30',
      borderClass: 'border-green-200 dark:border-green-800',
      icon: <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
    },
    {
      key: 'superacao' as PipelineCategory,
      title: '⭐ Superação',
      subtitle: '> 120%',
      colorClass: 'text-purple-700 dark:text-purple-400',
      bgClass: 'bg-purple-100 dark:bg-purple-900/30',
      borderClass: 'border-purple-200 dark:border-purple-800',
      icon: <Star className="w-5 h-5 text-amber-500" />
    }
  ];

  const remainingDays = getRemainingBusinessDays(new Date());

  if (data.length === 0) {
    return (
      <Card className="p-6">
        <p className="text-center text-muted-foreground">Nenhum dado disponível</p>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-semibold text-foreground">Pipeline de Performance</h3>
          <p className="text-sm text-muted-foreground">
            Visão estratégica por faixas de atingimento
          </p>
        </div>
        <Badge variant="outline" className="text-blue-600 dark:text-blue-400 border-blue-300">
          📅 {remainingDays} dias úteis restantes
        </Badge>
      </div>

      {/* Pipeline Kanban */}
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-4 min-w-max">
          {columns.map(col => (
            <PipelineColumn
              key={col.key}
              title={col.title}
              subtitle={col.subtitle}
              items={groupedData[col.key]}
              colorClass={col.colorClass}
              bgClass={col.bgClass}
              borderClass={col.borderClass}
              icon={col.icon}
              lastAccessMap={lastAccessMap}
            />
          ))}
        </div>
      </div>

      {/* Resumo */}
      <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t text-sm text-muted-foreground">
        <span>🚨 Crítico: {groupedData.critica.length}</span>
        <span>⚠️ Atenção: {groupedData.atencao.length}</span>
        <span>✅ Batida: {groupedData.batida.length}</span>
        <span>⭐ Superação: {groupedData.superacao.length}</span>
      </div>
    </Card>
  );
};

export default PerformancePipeline;
