import { Card } from "@/components/ui/card";
import { Gift } from "lucide-react";

interface BonificacaoExtraCardProps {
  value: number;
}

export const BonificacaoExtraCard = ({ value }: BonificacaoExtraCardProps) => {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(val);
  };

  return (
    <Card className="p-6 transition-all hover:shadow-lg bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-muted-foreground mb-1">
            Bonificação
          </h3>
          <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">
            {formatCurrency(value)}
          </p>
        </div>
        <div className="text-amber-500 opacity-20">
          <Gift className="w-8 h-8" />
        </div>
      </div>

      <div className="pt-3 border-t border-amber-200 dark:border-amber-800">
        <p className="text-xs text-muted-foreground">
          Bonificação acumulada
        </p>
      </div>
    </Card>
  );
};
