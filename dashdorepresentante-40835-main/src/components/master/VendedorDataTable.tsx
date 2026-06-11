import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpDown, ArrowUp, ArrowDown, TableIcon } from "lucide-react";
import { UserMetrics } from "@/data/mockData";
import { LastAccessMap } from "@/hooks/useLastAccess";
import { formatLastAccess } from "@/utils/timeAgo";

interface VendedorDataTableProps {
  data: UserMetrics[];
  lastAccessMap?: LastAccessMap;
}

type SortColumn = 'nome' | 'faturamento' | 'meta_faturamento' | 'atingimento' | 'margem' | 'mix' | 'positivacao' | 'horario_corte' | 'ultimo_acesso';
type SortDirection = 'asc' | 'desc';

const VendedorDataTable = ({ data, lastAccessMap = {} }: VendedorDataTableProps) => {
  const [sortColumn, setSortColumn] = useState<SortColumn>('faturamento');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }
  };

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      let aValue: number | string;
      let bValue: number | string;

      switch (sortColumn) {
        case 'nome':
          aValue = a.nome;
          bValue = b.nome;
          break;
        case 'faturamento':
          aValue = a.faturamento;
          bValue = b.faturamento;
          break;
        case 'meta_faturamento':
          aValue = a.meta_faturamento;
          bValue = b.meta_faturamento;
          break;
        case 'atingimento':
          aValue = a.meta_faturamento > 0 ? (a.faturamento / a.meta_faturamento) * 100 : 0;
          bValue = b.meta_faturamento > 0 ? (b.faturamento / b.meta_faturamento) * 100 : 0;
          break;
        case 'margem':
          aValue = a.margem;
          bValue = b.margem;
          break;
        case 'mix':
          aValue = a.mix;
          bValue = b.mix;
          break;
        case 'positivacao':
          aValue = a.positivacao;
          bValue = b.positivacao;
          break;
        case 'horario_corte':
          aValue = a.horario_corte;
          bValue = b.horario_corte;
          break;
        case 'ultimo_acesso':
          aValue = lastAccessMap[a.nome] || '';
          bValue = lastAccessMap[b.nome] || '';
          break;
        default:
          aValue = a.faturamento;
          bValue = b.faturamento;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' 
          ? aValue.localeCompare(bValue) 
          : bValue.localeCompare(aValue);
      }

      return sortDirection === 'asc' 
        ? (aValue as number) - (bValue as number) 
        : (bValue as number) - (aValue as number);
    });
  }, [data, sortColumn, sortDirection, lastAccessMap]);

  const getStatusColor = (atingimento: number) => {
    if (atingimento >= 100) return 'bg-green-500';
    if (atingimento >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const SortIcon = ({ column }: { column: SortColumn }) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="h-4 w-4 ml-1 opacity-50" />;
    }
    return sortDirection === 'asc' 
      ? <ArrowUp className="h-4 w-4 ml-1" /> 
      : <ArrowDown className="h-4 w-4 ml-1" />;
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TableIcon className="h-5 w-5 text-primary" />
          Matriz de Controle - Todos os Vendedores
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors"
                  onClick={() => handleSort('nome')}
                >
                  <div className="flex items-center">
                    Nome
                    <SortIcon column="nome" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors text-right"
                  onClick={() => handleSort('faturamento')}
                >
                  <div className="flex items-center justify-end">
                    Faturamento
                    <SortIcon column="faturamento" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors text-right"
                  onClick={() => handleSort('meta_faturamento')}
                >
                  <div className="flex items-center justify-end">
                    Meta
                    <SortIcon column="meta_faturamento" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors text-right"
                  onClick={() => handleSort('atingimento')}
                >
                  <div className="flex items-center justify-end">
                    % Atingido
                    <SortIcon column="atingimento" />
                  </div>
                </TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors text-right"
                  onClick={() => handleSort('margem')}
                >
                  <div className="flex items-center justify-end">
                    Margem
                    <SortIcon column="margem" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors text-right"
                  onClick={() => handleSort('mix')}
                >
                  <div className="flex items-center justify-end">
                    Mix
                    <SortIcon column="mix" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors text-right"
                  onClick={() => handleSort('positivacao')}
                >
                  <div className="flex items-center justify-end">
                    Positivação
                    <SortIcon column="positivacao" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors text-right"
                  onClick={() => handleSort('horario_corte')}
                >
                  <div className="flex items-center justify-end">
                    H. Corte
                    <SortIcon column="horario_corte" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted transition-colors"
                  onClick={() => handleSort('ultimo_acesso')}
                >
                  <div className="flex items-center">
                    Último Login
                    <SortIcon column="ultimo_acesso" />
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedData.map((vendedor) => {
                const atingimento = vendedor.meta_faturamento > 0 
                  ? (vendedor.faturamento / vendedor.meta_faturamento) * 100 
                  : 0;
                const lastAccess = formatLastAccess(lastAccessMap[vendedor.nome]);
                
                return (
                  <TableRow key={vendedor.nome} className="hover:bg-muted/30">
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {vendedor.nome}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(vendedor.faturamento)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatCurrency(vendedor.meta_faturamento)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {atingimento.toFixed(2)}%
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center">
                        <span 
                          className={`w-3 h-3 rounded-full ${getStatusColor(atingimento)}`}
                          title={atingimento >= 100 ? 'Meta batida' : atingimento >= 50 ? 'Em progresso' : 'Crítico'}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {vendedor.margem.toFixed(2)}%
                    </TableCell>
                    <TableCell className="text-right">
                      {vendedor.mix}
                    </TableCell>
                    <TableCell className="text-right">
                      {vendedor.positivacao}
                    </TableCell>
                    <TableCell className="text-right">
                      {vendedor.horario_corte.toFixed(2)}%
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
        <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-500" />
            <span>Meta batida (≥100%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-yellow-500" />
            <span>Em progresso (50-99%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500" />
            <span>Crítico (&lt;50%)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default VendedorDataTable;
