import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Package, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TABELA_MODIFIERS, calcPrecoBase, calcPrecoTabela, getModifierByNome } from "@/utils/precificacao";
import { useUltimaAtualizacaoCustos } from "@/hooks/useUltimaAtualizacaoCustos";

export interface ItemPedido {
  produto_id: string;
  codigo: string;
  descricao: string;
  /** mantido por compatibilidade — sempre null no novo fluxo */
  tabela_preco_id: string | null;
  /** nome do modificador (ex: "tabela_18") */
  nome_tabela: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
  cubagem_item: number;
}

interface Produto {
  id: string;
  codigo: string;
  descricao: string;
  cubagem: number;
  markup_base: number;
  custo_atual: number;
}

interface CatalogoProdutosProps {
  itens: ItemPedido[];
  onAddItem: (item: ItemPedido) => void;
  onNext: () => void;
  onBack: () => void;
  cubagemDisponivel: number;
}

const CatalogoProdutos = ({ itens, onAddItem, onNext, onBack, cubagemDisponivel }: CatalogoProdutosProps) => {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduto, setSelectedProduto] = useState<Produto | null>(null);
  const [selectedTabela, setSelectedTabela] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const ultimaAt = useUltimaAtualizacaoCustos();

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("produtos_nuvem")
        .select("id,codigo,descricao,cubagem,markup_base,custo_atual")
        .order("descricao");
      if (data) setProdutos(data as any);
    })();
  }, []);

  const filtered = produtos.filter(p => {
    const term = search.toLowerCase();
    return p.descricao.toLowerCase().includes(term) || p.codigo.toLowerCase().includes(term);
  });

  const openModal = (produto: Produto) => {
    setSelectedProduto(produto);
    setSelectedTabela("");
    setQuantidade(1);
    setModalOpen(true);
  };

  const precoBase = selectedProduto
    ? calcPrecoBase(Number(selectedProduto.custo_atual), Number(selectedProduto.markup_base))
    : 0;

  const semCusto = !!selectedProduto && Number(selectedProduto.custo_atual) <= 0;

  const selectedMod = getModifierByNome(selectedTabela);
  const precoCalculado = selectedMod ? calcPrecoTabela(precoBase, selectedMod.mod) : 0;

  const handleAdd = () => {
    if (!selectedProduto || !selectedMod || semCusto) return;
    const cubItem = Number(selectedProduto.cubagem) * quantidade;
    if (cubItem > cubagemDisponivel) {
      toast.error(`Cubagem excede capacidade! Disponível: ${cubagemDisponivel.toFixed(2)}`);
      return;
    }
    onAddItem({
      produto_id: selectedProduto.id,
      codigo: selectedProduto.codigo,
      descricao: selectedProduto.descricao,
      tabela_preco_id: null,
      nome_tabela: selectedMod.nome,
      quantidade,
      preco_unitario: precoCalculado,
      subtotal: Number((precoCalculado * quantidade).toFixed(2)),
      cubagem_item: cubItem,
    });
    setModalOpen(false);
    toast.success("Item adicionado ao pedido");
  };

  return (
    <div className="space-y-4">
      {ultimaAt && (
        <div className="text-xs text-muted-foreground bg-muted/40 rounded-md px-3 py-1.5">
          Custos atualizados em: <strong>{new Date(ultimaAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</strong>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Buscar produto..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Package className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>Nenhum produto encontrado</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[50vh] overflow-y-auto">
          {filtered.map(p => {
            const sem = Number(p.custo_atual) <= 0;
            return (
              <Card
                key={p.id}
                className={`p-3 flex items-center justify-between cursor-pointer hover:bg-accent/50 ${sem ? "opacity-70" : ""}`}
                onClick={() => openModal(p)}
              >
                <div>
                  <p className="text-sm font-medium text-foreground flex items-center gap-2">
                    {p.descricao}
                    {sem && <Badge variant="destructive" className="text-[10px]">Sem custo cadastrado</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">Cód: {p.codigo} | Cub: {p.cubagem}</p>
                </div>
                <Plus className="w-5 h-5 text-primary shrink-0" />
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-base">{selectedProduto?.descricao}</DialogTitle>
          </DialogHeader>

          {semCusto ? (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-700">Produto sem custo cadastrado</p>
                <p className="text-xs text-amber-700/80 mt-1">
                  O setor de Compras precisa cadastrar o custo deste item antes que ele possa ser comercializado.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Tabela de Preço</label>
                <Select value={selectedTabela} onValueChange={setSelectedTabela}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a tabela..." />
                  </SelectTrigger>
                  <SelectContent>
                    {TABELA_MODIFIERS.map(t => {
                      const preco = calcPrecoTabela(precoBase, t.mod);
                      return (
                        <SelectItem key={t.nome} value={t.nome}>
                          {t.label} — R$ {preco.toFixed(2).replace(".", ",")}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium">Quantidade</label>
                <Input type="number" min={1} value={quantidade} onChange={e => setQuantidade(Number(e.target.value) || 1)} />
              </div>

              {selectedMod && (
                <div className="bg-muted rounded-lg p-3 text-sm space-y-1">
                  <p>Preço unit.: <strong>R$ {precoCalculado.toFixed(2).replace(".", ",")}</strong></p>
                  <p>Subtotal: <strong>R$ {(precoCalculado * quantidade).toFixed(2).replace(".", ",")}</strong></p>
                  <p>Cubagem: <strong>{(Number(selectedProduto!.cubagem) * quantidade).toFixed(4)}</strong></p>
                </div>
              )}

              <Button onClick={handleAdd} disabled={!selectedTabela} className="w-full">
                Adicionar ao Pedido
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <div className="flex gap-3 pt-2">
        <Button variant="outline" onClick={onBack} className="flex-1">Voltar</Button>
        <Button onClick={onNext} disabled={itens.length === 0} className="flex-1">
          Ver Carrinho ({itens.length})
        </Button>
      </div>
    </div>
  );
};

export default CatalogoProdutos;
