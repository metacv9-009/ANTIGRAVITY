import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VendedorPerformance } from "@/utils/performanceCalculations";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { LastAccessMap } from "@/hooks/useLastAccess";
import { formatLastAccess } from "@/utils/timeAgo";

interface TeamDetailsListProps {
  performances: VendedorPerformance[];
  lastAccessMap?: LastAccessMap;
  onVendedorClick?: (vendedor: VendedorPerformance) => void;
}

const getStatusIcon = (percentual: number) => {
  if (percentual >= 100) return <TrendingUp className="w-4 h-4 text-green-500" />;
  if (percentual >= 70) return <Minus className="w-4 h-4 text-amber-500" />;
  return <TrendingDown className="w-4 h-4 text-red-500" />;
};

const getStatusBadge = (categoria: string) => {
  const badges: Record<string, { label: string; className: string }> = {
    urgente: { label: 'Urgente', className: 'bg-red-100 text-red-700' },
    atencao: { label: 'Atenção', className: 'bg-amber-100 text-amber-700' },
    atingida: { label: 'Atingida', className: 'bg-blue-100 text-blue-700' },
    excepcional: { label: 'Excepcional', className: 'bg-amber-100 text-amber-700' }
  };
  const badge = badges[categoria] || badges.atencao;
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.className}`}>
      {badge.label}
    </span>
  );
};

export const TeamDetailsList = ({ performances, lastAccessMap = {}, onVendedorClick }: TeamDetailsListProps) => {
  // Ordena por percentual de ritmo (menor primeiro para destacar quem precisa de atenção)
  const sortedPerformances = [...performances].sort((a, b) => a.percentualRitmo - b.percentualRitmo);

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Detalhes da Equipe</h3>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendedor</TableHead>
              <TableHead className="text-right">Faturamento</TableHead>
              <TableHead className="text-right">Meta</TableHead>
              <TableHead className="text-right">% Atingido</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead>Último Acesso</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedPerformances.map((perf) => {
              const lastAccess = formatLastAccess(lastAccessMap[perf.nome]);
              return (
              <TableRow 
                key={perf.nome}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => onVendedorClick?.(perf)}
              >
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(perf.percentualRitmo)}
                    <span className="truncate max-w-[200px]" title={perf.nome}>
                      {perf.nome}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  R$ {perf.metrics.faturamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right">
                  R$ {perf.metrics.meta_faturamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right">
                  <span className={`font-semibold ${
                    perf.percentualRitmo >= 100 ? 'text-green-600' : 
                    perf.percentualRitmo >= 70 ? 'text-amber-600' : 'text-red-600'
                  }`}>
                    {perf.percentualRitmo.toFixed(2)}%
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  {getStatusBadge(perf.categoria)}
                </TableCell>
                <TableCell>
                  <span className={`text-xs whitespace-nowrap ${lastAccess.className}`}>
                    {lastAccess.icon} {lastAccess.text}
                  </span>
                </TableCell>
              </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
