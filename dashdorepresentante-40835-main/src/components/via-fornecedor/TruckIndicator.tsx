import { Truck, CheckCircle2, AlertTriangle, Sparkles } from "lucide-react";

interface TruckIndicatorProps {
  cubagem_usada: number;
  capacidade_total: number;
  cubagem_carrinho?: number;
  min?: number;
  max?: number;
}

const TruckIndicator = ({
  cubagem_usada,
  capacidade_total,
  cubagem_carrinho = 0,
  min = 54,
  max = 55.5,
}: TruckIndicatorProps) => {
  const garantido = cubagem_usada;
  const carrinho = cubagem_carrinho;
  const projecao = garantido + carrinho;

  const garantidoExcedeu = garantido > max;
  const garantidoDentroFaixa = garantido >= min && garantido <= max;
  const projecaoExcedeu = projecao > max;
  const projecaoFechaCarreta = projecao >= min && projecao <= max && garantido < min;

  // Larguras (cap visual em max)
  const pctGarantido = Math.min((garantido / max) * 100, 100);
  const pctCarrinho = Math.min(((carrinho) / max) * 100, Math.max(100 - pctGarantido, 0));

  // Cor do segmento garantido
  let garantidoBg = "bg-blue-600";
  if (garantidoExcedeu) garantidoBg = "bg-destructive";
  else if (garantidoDentroFaixa) garantidoBg = "bg-emerald-500";

  // Estado geral (ícone + texto)
  let Icon = Truck;
  let textColor = "text-amber-700";
  let mensagem = `Faltam ${Math.max(min - projecao, 0).toFixed(2)} cub para fechar a carreta`;
  let ShowSparkles = false;

  if (projecaoExcedeu) {
    Icon = AlertTriangle;
    textColor = "text-destructive";
    mensagem = `Projeção excede ${max.toFixed(2)} cub — remova itens do carrinho`;
  } else if (garantidoExcedeu) {
    Icon = AlertTriangle;
    textColor = "text-destructive";
    mensagem = `Carreta garantida excedeu ${max.toFixed(2)} cub — cancele um pedido`;
  } else if (garantidoDentroFaixa) {
    Icon = CheckCircle2;
    textColor = "text-emerald-700";
    mensagem = "Carreta garantida pronta para despachar";
  } else if (projecaoFechaCarreta) {
    Icon = Sparkles;
    textColor = "text-emerald-700";
    mensagem = "Essa venda fecha a carreta! Aprove o orçamento para liberar";
    ShowSparkles = true;
  }

  // Listras diagonais para o segmento "carrinho"
  const stripesStyle: React.CSSProperties = {
    backgroundImage:
      "repeating-linear-gradient(45deg, hsl(var(--background) / 0.35) 0 4px, transparent 4px 8px)",
  };

  return (
    <div className="flex items-center gap-3 bg-card border rounded-lg px-4 py-3">
      <Icon className={`w-6 h-6 shrink-0 ${textColor} ${ShowSparkles ? "animate-pulse" : ""}`} />
      <div className="flex-1 min-w-0">
        <div className="flex justify-between text-xs mb-1">
          <span className="font-medium text-foreground">Minha Carreta Constellation</span>
          <span className="text-muted-foreground">
            {projecao.toFixed(2)} / {max.toFixed(2)} cub
          </span>
        </div>

        {/* Barra empilhada */}
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className={`absolute left-0 top-0 h-full ${garantidoBg} transition-all`}
            style={{ width: `${pctGarantido}%` }}
            title={`Garantido: ${garantido.toFixed(2)} cub`}
          />
          {carrinho > 0 && (
            <div
              className="absolute top-0 h-full bg-amber-300/70 transition-all"
              style={{ left: `${pctGarantido}%`, width: `${pctCarrinho}%`, ...stripesStyle }}
              title={`Simulação — itens no carrinho atual: ${carrinho.toFixed(2)} cub`}
            />
          )}
        </div>

        {/* Detalhe garantido / carrinho / projeção */}
        <div className="flex justify-between items-center mt-1 gap-2">
          <p className={`text-xs font-medium ${textColor} truncate`}>{mensagem}</p>
          <p className="text-[10px] text-muted-foreground shrink-0">
            Garantido: <strong className="text-foreground">{garantido.toFixed(2)} cub</strong>
            {carrinho > 0 && (
              <>
                {" • "}No Carrinho: <strong className="text-foreground">{carrinho.toFixed(2)} cub</strong>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default TruckIndicator;
