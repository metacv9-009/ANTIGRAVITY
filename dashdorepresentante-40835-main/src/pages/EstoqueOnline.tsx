import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { fetchStockData, StockItem } from "@/services/googleSheets";
import { ArrowLeft, RefreshCw, Search, Package } from "lucide-react";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";

const CATEGORIES: Record<string, { label: string; emoji: string; keywords: string[] }> = {
  todos: { label: "Todos", emoji: "🔍", keywords: [] },
  panificacao: { label: "Panificação", emoji: "🍞", keywords: ["BOLO", "FORMINHA", "PAPELAO"] },
  pizzaria: { label: "Pizzaria", emoji: "🍕", keywords: ["PIZZA"] },
  descartaveis: { label: "Descartáveis", emoji: "🍽️", keywords: ["PRATO", "BANDEJA", "COPOBRAS"] },
  limpeza: { label: "Limpeza", emoji: "🧼", keywords: ["ESPONJA", "SABONETE", "LUVA"] },
  embalagens: { label: "Embalagens", emoji: "🛍️", keywords: ["SACO", "SACOLA", "ENVELOPE"] },
};

const EstoqueOnline = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("todos");

  const selectedCD = sessionStorage.getItem("selectedCD") as "pg" | null;

  useEffect(() => {
    if (!selectedCD) {
      navigate("/");
      return;
    }
    loadData();
  }, [selectedCD]);

  const loadData = async () => {
    if (!selectedCD) return;
    setLoading(true);
    try {
      const data = await fetchStockData(selectedCD);
      setItems(data);
    } catch (error) {
      toast.error("Erro ao carregar estoque");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    let result = items;

    // Category filter
    if (activeCategory !== "todos") {
      const keywords = CATEGORIES[activeCategory].keywords;
      result = result.filter(item =>
        keywords.some(k => item.descricao.toUpperCase().includes(k))
      );
    }

    // Search filter
    if (search.trim()) {
      const q = search.toUpperCase().trim();
      result = result.filter(item =>
        item.descricao.toUpperCase().includes(q) || item.codigo.toUpperCase().includes(q)
      );
    }

    return result;
  }, [items, activeCategory, search]);

  const getStockBadge = (estoque: number) => {
    if (estoque > 20) {
      return <Badge className="bg-green-500/20 text-green-700 border-green-500/30 hover:bg-green-500/30">🟢 Estoque Alto: {estoque}</Badge>;
    }
    return <Badge className="bg-amber-500/20 text-amber-700 border-amber-500/30 hover:bg-amber-500/30">🟡 Últimas Unidades: {estoque}</Badge>;
  };

  const handleBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando estoque...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={handleBack}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-base sm:text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
                  <Package className="w-5 h-5 text-primary" />
                  Produtos Não Positivados no Mês
                </h1>
                <p className="text-xs text-muted-foreground">
                  Última atualização: 24/03/2026 • {filtered.length} produtos
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={loadData}>
              <RefreshCw className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Atualizar</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por código ou descrição..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {Object.entries(CATEGORIES).map(([key, cat]) => (
            <Button
              key={key}
              variant={activeCategory === key ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCategory(key)}
              className="text-xs sm:text-sm"
            >
              {cat.emoji} {cat.label}
            </Button>
          ))}
        </div>

        {/* Results */}
        {filtered.length === 0 ? (
          <Card className="p-8 text-center">
            <Package className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Nenhum produto encontrado</p>
          </Card>
        ) : isMobile ? (
          /* Mobile: Cards */
          <div className="space-y-2">
            {filtered.map((item, i) => (
              <Card key={i} className="p-3">
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">{item.codigo}</p>
                  <p className="font-semibold text-sm text-foreground break-words">{item.descricao}</p>
                  {getStockBadge(item.estoque)}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          /* Desktop: Table */
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Código</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Descrição</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Estoque</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item, i) => (
                    <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 text-sm text-muted-foreground">{item.codigo}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-foreground">{item.descricao}</td>
                      <td className="px-4 py-3 text-right">{getStockBadge(item.estoque)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
};

export default EstoqueOnline;
