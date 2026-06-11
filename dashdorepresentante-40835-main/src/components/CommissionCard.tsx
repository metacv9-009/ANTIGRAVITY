import { Card } from "@/components/ui/card";
import { DollarSign } from "lucide-react";

interface CommissionCardProps {
  value: number;
}

export const CommissionCard = ({ value }: CommissionCardProps) => {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(val);
  };

  return (
    <Card className="p-6 transition-all hover:shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-200 dark:border-green-800">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-muted-foreground mb-1">
            Comissão a Receber
          </h3>
          <p className="text-3xl font-bold text-green-600 dark:text-green-400">
            {formatCurrency(value)}
          </p>
        </div>
        <div className="text-green-500 opacity-20">
          <DollarSign className="w-8 h-8" />
        </div>
      </div>

      <div className="pt-3 border-t border-green-200 dark:border-green-800">
        <p className="text-xs text-muted-foreground">
          Lucro acumulado até ontem
        </p>
      </div>
    </Card>
  );
};
