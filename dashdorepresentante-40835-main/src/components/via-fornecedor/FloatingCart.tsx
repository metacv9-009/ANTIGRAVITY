import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Trash2, Plus, Minus } from "lucide-react";
import { ItemPedido } from "./CatalogoProdutos";

interface FloatingCartProps {
  itens: ItemPedido[];
  onRemoveItem: (index: number) => void;
  onUpdateQuantity: (index: number, novaQtd: number) => void;
}

const FloatingCart = ({ itens, onRemoveItem, onUpdateQuantity }: FloatingCartProps) => {
  const [open, setOpen] = useState(false);
  const total = itens.reduce((acc, i) => acc + i.subtotal, 0);
  const cubagem = itens.reduce((acc, i) => acc + i.cubagem_item, 0);
  const qtdItens = itens.length;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-primary text-primary-foreground rounded-full shadow-lg hover:shadow-xl px-4 py-3 transition-all hover:scale-105"
        aria-label="Abrir carrinho"
      >
        <div className="relative">
          <ShoppingCart className="w-5 h-5" />
          {qtdItens > 0 && (
            <Badge className="absolute -top-3 -right-3 h-5 min-w-[20px] px-1 bg-amber-500 text-white border-2 border-background text-[10px]">
              {qtdItens}
            </Badge>
          )}
        </div>
        <div className="text-left hidden sm:block">
          <p className="text-[10px] opacity-80 leading-none">Carrinho</p>
          <p className="text-sm font-bold leading-tight">R$ {total.toFixed(2)}</p>
        </div>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary" />
              Carrinho — Edição livre
            </DialogTitle>
          </DialogHeader>

          {itens.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">Carrinho vazio</Card>
          ) : (
            <>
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
                        <TableCell className="text-xs max-w-[200px]">
                          <span className="block truncate font-medium">{item.descricao}</span>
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

              <Card className="p-4 flex justify-between items-center mt-4">
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="text-xl font-bold text-foreground">R$ {total.toFixed(2)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Cubagem</p>
                  <p className="text-lg font-semibold">{cubagem.toFixed(4)}</p>
                </div>
              </Card>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FloatingCart;
