import { Card } from "@/components/ui/card";
import { Gift } from "lucide-react";

interface BonificacaoCardProps {
  value: number;
}

export const BonificacaoCard = ({ value }: BonificacaoCardProps) => {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(val);
  };

  return (
    <Card className="p-6 transition-all hover:shadow-lg bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-purple-200 dark:border-purple-800">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-muted-foreground mb-1">
            Premiação
          </h3>
          <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
            {formatCurrency(value)}
          </p>
        </div>
        <div className="text-purple-500 opacity-20">
          <Gift className="w-8 h-8" />
        </div>
      </div>

      <div className="pt-3 border-t border-purple-200 dark:border-purple-800">
        <p className="text-xs text-muted-foreground">
          Premiação acumulada
        </p>
      </div>
    </Card>
  );
};
