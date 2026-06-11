import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";

interface DialogAgruparCarretaProps {
  open: boolean;
  onOpenChange: (val: boolean) => void;
  pedidosIds: string[];
  onSucesso: () => void;
}

export default function DialogAgruparCarreta({ open, onOpenChange, pedidosIds, onSucesso }: DialogAgruparCarretaProps) {
  const [loading, setLoading] = useState(false);
  const [motorista, setMotorista] = useState("");
  const [placa, setPlaca] = useState("");
  const [previsao, setPrevisao] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const { toast } = useToast();

  const handleAgrupar = async () => {
    if (pedidosIds.length === 0) return;
    setLoading(true);

    try {
      // Gerar código de carreta
      const codigo_carreta = `CAR-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(Math.random() * 10000).toString().padStart(4, "0")}`;

      // Inserir na tabela romaneios_carreta
      const { data: carreta, error: erroCarreta } = await supabase
        .from("romaneios_carreta")
        .insert({
          codigo_carreta,
          motorista_nome: motorista || null,
          placa_veiculo: placa || null,
          data_previsao_saida: previsao || null,
          observacoes: observacoes || null,
          status_carreta: "EM_PREPARACAO",
        })
        .select("id")
        .single();

      if (erroCarreta || !carreta) throw erroCarreta;

      // Atualizar pedidos
      const { error: erroPedidos } = await supabase
        .from("pedidos_nuvem")
        .update({
          romaneio_carreta_id: carreta.id,
          codigo_carreta,
        })
        .in("id", pedidosIds);

      if (erroPedidos) throw erroPedidos;

      toast({
        title: "Sucesso",
        description: `Carreta ${codigo_carreta} criada com ${pedidosIds.length} pedidos.`,
      });

      onSucesso();
      onOpenChange(false);
      setMotorista("");
      setPlaca("");
      setPrevisao("");
      setObservacoes("");
    } catch (err: any) {
      console.error(err);
      toast({
        variant: "destructive",
        title: "Erro ao agrupar",
        description: err.message || "Não foi possível criar o romaneio.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-primary" />
            Agrupar em Carreta
          </DialogTitle>
          <DialogDescription>
            Você está agrupando {pedidosIds.length} pedido(s) em um novo romaneio de carreta.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="motorista">Motorista (Opcional)</Label>
            <Input id="motorista" value={motorista} onChange={(e) => setMotorista(e.target.value)} placeholder="Nome do motorista..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="placa">Placa (Opcional)</Label>
              <Input id="placa" value={placa} onChange={(e) => setPlaca(e.target.value)} placeholder="ABC-1234" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="previsao">Previsão Saída</Label>
              <Input id="previsao" type="date" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="obs">Observações</Label>
            <Input id="obs" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Detalhes adicionais..." />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancelar
          </Button>
          <Button onClick={handleAgrupar} disabled={loading} className="gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}
            Confirmar Fechamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
