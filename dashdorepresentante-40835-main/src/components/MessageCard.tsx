import { AlertTriangle, Trophy } from "lucide-react";

interface MessageCardProps {
  mensagem: string;
  isPerformanceGood: boolean;
}

export const MessageCard = ({ mensagem, isPerformanceGood }: MessageCardProps) => {
  if (isPerformanceGood) {
    // ESTILO ELOGIO - Verde, estático, ícone positivo
    return (
      <div className="bg-green-50 border-2 border-green-500 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 lg:mb-8 flex items-start gap-2 sm:gap-3">
        <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-green-600 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="text-green-800 font-bold text-sm sm:text-base">
            🏆 Excelente Trabalho!
          </h3>
          <p className="text-green-700 text-xs sm:text-sm mt-1">
            {mensagem}
          </p>
        </div>
      </div>
    );
  }

  // ESTILO ALERTA - Vermelho, pulsante, ícone de alerta
  return (
    <div className="animate-pulse-critical bg-red-50 border-2 border-red-500 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 lg:mb-8 flex items-start gap-2 sm:gap-3">
      <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600 flex-shrink-0 mt-0.5" />
      <div>
        <h3 className="text-red-800 font-bold text-sm sm:text-base">
          ⚠️ Atenção Urgente!
        </h3>
        <p className="text-red-700 text-xs sm:text-sm mt-1">
          {mensagem}
        </p>
      </div>
    </div>
  );
};
