import { Card } from "@/components/ui/card";
import { Users } from "lucide-react";

interface PositivacaoCardProps {
  value: number;
}

export const PositivacaoCard = ({ value }: PositivacaoCardProps) => {
  const formatNumber = (val: number) => {
    return val.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
  };

  return (
    <Card className="p-6 transition-all hover:shadow-lg bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-950/20 dark:to-violet-950/20 border-purple-200 dark:border-purple-800">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-muted-foreground mb-1">
            Positivação de Clientes
          </h3>
          <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
            {formatNumber(value)}
          </p>
        </div>
        <div className="text-purple-500 opacity-20">
          <Users className="w-8 h-8" />
        </div>
      </div>

      <div className="pt-3 border-t border-purple-200 dark:border-purple-800">
        <p className="text-xs text-muted-foreground">
          Clientes positivados até ontem
        </p>
      </div>
    </Card>
  );
};
