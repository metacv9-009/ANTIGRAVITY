import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { VendedorPerformance } from "@/utils/performanceCalculations";
import { CommissionCard } from "@/components/CommissionCard";

import { BonificacaoCard } from "@/components/BonificacaoCard";
import { BonificacaoExtraCard } from "@/components/BonificacaoExtraCard";
import { KPICard } from "@/components/KPICard";
import { ArrowLeft, User } from "lucide-react";

interface VendedorDetailModalProps {
  vendedor: VendedorPerformance | null;
  isOpen: boolean;
  onClose: () => void;
}

export const VendedorDetailModal = ({ vendedor, isOpen, onClose }: VendedorDetailModalProps) => {
  if (!vendedor) return null;

  const { metrics } = vendedor;

  const formatCurrency = (value: number) => {
    return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-full">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-xl">{vendedor.nome}</DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Atingimento: <span className={`font-semibold ${
                    vendedor.percentualRitmo >= 100 ? 'text-green-600' : 
                    vendedor.percentualRitmo >= 70 ? 'text-amber-600' : 'text-red-600'
                  }`}>{vendedor.percentualRitmo.toFixed(2)}%</span>
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={onClose}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar para a Equipe
            </Button>
          </div>
        </DialogHeader>

        <div className="mt-6 space-y-6">
          {/* Commission and Gordura Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CommissionCard value={metrics.comissao} />
          </div>

          {/* Bonificacao Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <BonificacaoCard value={metrics.bonificacao} />
            <BonificacaoExtraCard value={metrics.bonificacao_extra} />
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <KPICard
              title="Faturamento"
              current={metrics.faturamento}
              target={metrics.meta_faturamento}
              formatValue={formatCurrency}
              formatType="currency"
            />
            <KPICard
              title="Margem"
              current={metrics.margem}
              target={metrics.meta_margem}
              formatValue={formatCurrency}
              formatType="percentage"
              showDailyRhythm={false}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <KPICard
              title="Mix de Produtos"
              current={metrics.mix}
              target={metrics.meta_mix}
              formatType="number"
            />
            <KPICard
              title="Positivação"
              current={metrics.positivacao}
              target={metrics.meta_positivacao}
              formatType="number"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <KPICard
              title="Horário de Corte"
              current={metrics.horario_corte}
              target={80}
              formatType="percentage"
              showDailyRhythm={false}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
