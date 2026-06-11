import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";

interface PedidoCabecalhoProps {
  clienteNome: string;
  observacoes: string;
  onChangeObs: (v: string) => void;
  onNext: () => void;
  onBack: () => void;
}

const PedidoCabecalho = ({ clienteNome, observacoes, onChangeObs, onNext, onBack }: PedidoCabecalhoProps) => {
  return (
    <div className="space-y-6">
      <Card className="p-4">
        <p className="text-sm text-muted-foreground">Cliente selecionado</p>
        <p className="font-semibold text-foreground">{clienteNome}</p>
      </Card>

      <Card className="p-5 border-2 border-primary/30 bg-primary/5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1">
            <Badge variant="default" className="mb-1">Etapa Inicial</Badge>
            <h3 className="text-lg font-bold text-foreground leading-tight">Solicitação de Orçamento</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Esta etapa é uma solicitação de custos para o setor de Compras validar antes do fechamento.
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Observações de Entrega Direta</label>
        <Textarea
          placeholder="Ex: Carreta Constellation entra na doca 2..."
          value={observacoes}
          onChange={e => onChangeObs(e.target.value)}
          rows={3}
        />
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">Voltar</Button>
        <Button onClick={onNext} className="flex-1">
          Avançar para Catálogo
        </Button>
      </div>
    </div>
  );
};

export default PedidoCabecalho;
