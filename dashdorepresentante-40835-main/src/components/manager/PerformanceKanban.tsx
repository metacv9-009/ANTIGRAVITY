import { Card } from "@/components/ui/card";
import { VendedorPerformance, PerformanceCategory, groupByCategory } from "@/utils/performanceCalculations";
import { AlertTriangle, AlertCircle, CheckCircle2, Trophy, TrendingUp, TrendingDown } from "lucide-react";
import { LastAccessMap } from "@/hooks/useLastAccess";
import { formatLastAccess } from "@/utils/timeAgo";

interface PerformanceKanbanProps {
  performances: VendedorPerformance[];
  lastAccessMap?: LastAccessMap;
  onVendedorClick?: (vendedor: VendedorPerformance) => void;
}

interface KanbanColumnProps {
  title: string;
  items: VendedorPerformance[];
  colorClass: string;
  bgClass: string;
  icon: React.ReactNode;
  lastAccessMap?: LastAccessMap;
  onItemClick?: (vendedor: VendedorPerformance) => void;
}

const KanbanColumn = ({ title, items, colorClass, bgClass, icon, lastAccessMap = {}, onItemClick }: KanbanColumnProps) => (
  <div className="flex flex-col h-full">
    <div className={`flex items-center gap-2 p-3 rounded-t-lg ${bgClass}`}>
      {icon}
      <h3 className={`font-semibold text-sm ${colorClass}`}>{title}</h3>
      <span className={`ml-auto text-xs font-bold px-2 py-1 rounded-full ${bgClass} ${colorClass}`}>
        {items.length}
      </span>
    </div>
    <div className={`flex-1 p-2 space-y-2 border-x border-b rounded-b-lg ${bgClass.replace('/20', '/5')}`}>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">
          Nenhum vendedor
        </p>
      ) : (
        items.map((item) => {
          const lastAccess = formatLastAccess(lastAccessMap[item.nome]);
          return (
            <Card 
              key={item.nome} 
              className="p-3 hover:shadow-md transition-shadow cursor-pointer hover:bg-muted/50"
              onClick={() => onItemClick?.(item)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate" title={item.nome}>
                    {item.nome}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Faturamento: R$ {item.metrics.faturamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {item.percentualRitmo >= 100 ? (
                    <TrendingUp className="w-3 h-3 text-green-500" />
                  ) : (
                    <TrendingDown className="w-3 h-3 text-red-500" />
                  )}
                  <span className={`text-sm font-bold ${
                    item.percentualRitmo >= 100 ? 'text-green-600' : 
                    item.percentualRitmo >= 70 ? 'text-amber-600' : 'text-red-600'
                  }`}>
                    {item.percentualRitmo.toFixed(2)}%
                  </span>
                </div>
              </div>
              {/* Footer with last access */}
              <div className="mt-2 pt-2 border-t border-border/50">
                <span className={`text-xs ${lastAccess.className}`}>
                  {lastAccess.icon} {lastAccess.text}
                </span>
              </div>
            </Card>
          );
        })
      )}
    </div>
  </div>
);

export const PerformanceKanban = ({ performances, lastAccessMap = {}, onVendedorClick }: PerformanceKanbanProps) => {
  const grouped = groupByCategory(performances);

  const columns: { key: PerformanceCategory; title: string; colorClass: string; bgClass: string; icon: React.ReactNode }[] = [
    {
      key: 'urgente',
      title: 'Plano de Ação Urgente',
      colorClass: 'text-red-700',
      bgClass: 'bg-red-500/20',
      icon: <AlertTriangle className="w-4 h-4 text-red-600" />
    },
    {
      key: 'atencao',
      title: 'Atenção Necessária',
      colorClass: 'text-amber-700',
      bgClass: 'bg-amber-500/20',
      icon: <AlertCircle className="w-4 h-4 text-amber-600" />
    },
    {
      key: 'atingida',
      title: 'Meta Atingida',
      colorClass: 'text-blue-700',
      bgClass: 'bg-blue-500/20',
      icon: <CheckCircle2 className="w-4 h-4 text-blue-600" />
    },
    {
      key: 'excepcional',
      title: 'Performance Excepcional',
      colorClass: 'text-amber-700',
      bgClass: 'bg-amber-500/20',
      icon: <Trophy className="w-4 h-4 text-amber-500" />
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {columns.map(col => (
        <KanbanColumn
          key={col.key}
          title={col.title}
          items={grouped[col.key]}
          colorClass={col.colorClass}
          bgClass={col.bgClass}
          icon={col.icon}
          lastAccessMap={lastAccessMap}
          onItemClick={onVendedorClick}
        />
      ))}
    </div>
  );
};
