import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, Plus, Minus } from "lucide-react";
import { ItemPedido } from "./CatalogoProdutos";
import TruckIndicator from "./TruckIndicator";

interface CarrinhoResumoProps {
  itens: ItemPedido[];
  onRemoveItem: (index: number) => void;
  onUpdateQuantity: (index: number, novaQtd: number) => void;
  onNext: () => void;
  onBack: () => void;
  cubagemUsada: number;
  cubagemCarreta?: number;
  capacidadeCaminhao: number;
}

const CarrinhoResumo = ({ itens, onRemoveItem, onUpdateQuantity, onNext, onBack, cubagemUsada, cubagemCarreta = 0, capacidadeCaminhao }: CarrinhoResumoProps) => {
  const total = itens.reduce((acc, i) => acc + i.subtotal, 0);
  const cubagemPedido = itens.reduce((acc, i) => acc + i.cubagem_item, 0);

  return (
    <div className="space-y-4">
      <TruckIndicator cubagem_usada={cubagemCarreta} capacidade_total={capacidadeCaminhao} cubagem_carrinho={cubagemUsada} />

      {itens.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">Carrinho vazio</Card>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead className="text-center">Qtd</TableHead>
                <TableHead className="text-right">Preço</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-right">Cub.</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {itens.map((item, idx) => (
                <TableRow key={idx}>
                  <TableCell className="text-xs max-w-[180px]">
                    <span className="block truncate">{item.descricao}</span>
                    <span className="block text-muted-foreground">{item.nome_tabela}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => onUpdateQuantity(idx, Math.max(1, item.quantidade - 1))}
                        disabled={item.quantidade <= 1}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center text-sm font-semibold">{item.quantidade}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => onUpdateQuantity(idx, item.quantidade + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">R$ {item.preco_unitario.toFixed(2)}</TableCell>
                  <TableCell className="text-right font-medium">R$ {item.subtotal.toFixed(2)}</TableCell>
                  <TableCell className="text-right">{item.cubagem_item.toFixed(4)}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemoveItem(idx)}
                      className="hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Card className="p-4 flex justify-between items-center">
        <div>
          <p className="text-sm text-muted-foreground">Total do Pedido</p>
          <p className="text-xl font-bold text-foreground">R$ {total.toFixed(2)}</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Cubagem</p>
          <p className="text-lg font-semibold">{cubagemPedido.toFixed(4)}</p>
        </div>
      </Card>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">Voltar ao Catálogo</Button>
        <Button onClick={onNext} disabled={itens.length === 0} className="flex-1">Finalizar Pedido</Button>
      </div>
    </div>
  );
};

export default CarrinhoResumo;
