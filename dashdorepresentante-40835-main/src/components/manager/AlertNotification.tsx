import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { VendedorPerformance } from "@/utils/performanceCalculations";

interface AlertNotificationProps {
  criticalVendedores: VendedorPerformance[];
}

export const AlertNotification = ({ criticalVendedores }: AlertNotificationProps) => {
  const alertCount = criticalVendedores.length;

  // Extrai o primeiro nome do vendedor
  const getFirstName = (fullName: string) => {
    // Remove prefixo como "N.C.P 01 " e pega o primeiro nome
    const cleanName = fullName.replace(/^N\.C\.P\s*\d+\s*/i, "");
    return cleanName.split(" ")[0];
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="relative flex-1 sm:flex-none">
          <Bell className="w-4 h-4" />
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              {alertCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 bg-card border border-border shadow-lg z-50" align="end">
        <div className="space-y-2">
          <h4 className="font-semibold text-sm text-foreground border-b border-border pb-2">
            🔔 Alertas de Performance
          </h4>
          {alertCount === 0 ? (
            <p className="text-sm text-muted-foreground py-2">
              ✅ Nenhum vendedor em situação crítica.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {criticalVendedores.map((vendedor, index) => (
                <div
                  key={index}
                  className="p-2 bg-red-500/10 border border-red-500/20 rounded-md"
                >
                  <p className="text-sm text-foreground">
                    ⚠️ <span className="font-medium">{getFirstName(vendedor.nome)}</span>{" "}
                    está com apenas{" "}
                    <span className="font-bold text-red-500">
                      {vendedor.percentualRitmo.toFixed(2)}%
                    </span>{" "}
                    de ritmo.
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
