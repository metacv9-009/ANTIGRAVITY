import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ShoppingCart, Settings, Truck, CheckCircle2, Plus, Minus, Trash2, FileText, ShoppingBag, ShoppingBasket, Pencil, Check, X, FileDown, ThumbsUp, XCircle, Clock, Sparkles, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { isViaFornecedorUser } from "@/data/managers";
import { toast } from "sonner";
import TruckIndicator from "@/components/via-fornecedor/TruckIndicator";
import ClienteSelection from "@/components/via-fornecedor/ClienteSelection";
import PedidoCabecalho from "@/components/via-fornecedor/PedidoCabecalho";
import CatalogoProdutos, { ItemPedido } from "@/components/via-fornecedor/CatalogoProdutos";
import CarrinhoResumo from "@/components/via-fornecedor/CarrinhoResumo";
import Checkout from "@/components/via-fornecedor/Checkout";
import AdminUpload from "@/components/via-fornecedor/AdminUpload";
import FloatingCart from "@/components/via-fornecedor/FloatingCart";
import AvisoBanner from "@/components/compras/AvisoBanner";
import { usePedidoPrecificadoListener } from "@/hooks/usePedidoPrecificadoListener";
import { gerarPedidoPDF } from "@/utils/gerarPedidoPDF";
import { dispatchWebhook } from "@/utils/dispatchWebhook";
import { getTelefoneVendedor } from "@/data/vendedoresTelefones";

interface CaminhaoState {
  id: string;
  capacidade_total: number;
  cubagem_usada: number;
  status: string;
  vendedores_confirmados?: string[];
}

interface PedidoItemSync {
  id: string;
  descricao: string;
  codigo: string;
  unidade: string;
  nome_tabela: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
  cubagem_item: number;
}

interface PedidoSincronizado {
  id: string;
  cliente_id: string;
  cliente_nome: string;
  cliente_fantasia?: string;
  cliente_cnpj?: string;
  cliente_endereco?: string;
  total: number;
  cubagem_total: number;
  status_transacao: string;
  created_at: string;
  qtd_itens: number;
  itens: PedidoItemSync[];
  previsao_entrega_dias?: number | null;
}

const STEPS = ["Cliente", "Pedido", "Catálogo", "Carrinho", "Checkout"];

const MAX_CLIENTES_POR_REGIAO = 4;

/**
 * Extrai a "região" do endereço livre do cliente.
 * Heurística: pega o último segmento separado por vírgula ou hífen,
 * normaliza em MAIÚSCULAS, remove CEP. Sem endereço → "SEM REGIÃO".
 */
const extractRegiao = (endereco?: string | null): string => {
  if (!endereco) return "SEM REGIÃO";
  const semCep = endereco.replace(/\b\d{5}-?\d{3}\b/g, "");
  const partes = semCep.split(/[,–-]/).map(p => p.trim()).filter(Boolean);
  const ultimo = partes[partes.length - 1] || semCep.trim();
  return (ultimo || "SEM REGIÃO").toUpperCase().replace(/\s+/g, " ").slice(0, 60);
};

const EditableQty = ({
  value,
  onConfirm,
}: {
  value: number;
  onConfirm: (novaQtd: number) => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const start = () => {
    setDraft(String(value));
    setEditing(true);
  };
  const cancel = () => {
    setDraft(String(value));
    setEditing(false);
  };
  const confirm = () => {
    const n = Math.max(1, Math.floor(Number(draft) || 0));
    setEditing(false);
    if (n !== value) onConfirm(n);
    else setDraft(String(value));
  };

  return (
    <div className="flex items-center gap-1">
      <Input
        type="number"
        inputMode="numeric"
        min={1}
        readOnly={!editing}
        value={editing ? draft : String(value)}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => editing && e.currentTarget.select()}
        onKeyDown={(e) => {
          if (!editing) return;
          if (e.key === "Enter") confirm();
          if (e.key === "Escape") cancel();
        }}
        className={`h-6 w-10 text-center text-xs font-semibold px-1 ${
          editing ? "ring-2 ring-primary" : "cursor-default"
        }`}
      />
      {editing ? (
        <>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="h-6 w-6 border-emerald-500 hover:bg-emerald-50"
            onClick={confirm}
            aria-label="Confirmar nova quantidade"
          >
            <Check className="w-3 h-3 text-emerald-600" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="h-6 w-6"
            onClick={cancel}
            aria-label="Cancelar edição"
          >
            <X className="w-3 h-3 text-muted-foreground" />
          </Button>
        </>
      ) : (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-6 w-6 hover:bg-primary/10"
          onClick={start}
          aria-label="Editar quantidade"
        >
          <Pencil className="w-3 h-3 text-primary" />
        </Button>
      )}
    </div>
  );
};

const ViaFornecedor = () => {
  const navigate = useNavigate();
  const currentUser = sessionStorage.getItem("currentUser") || "";
  const STORAGE_KEY = `viaFornecedor:order:${currentUser}`;

  // Carrega o rascunho salvo (uma vez na montagem)
  const loadDraft = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as {
        step: number;
        selectedCliente: { id: string; razao_social: string } | null;
        observacoes: string;
        itens: ItemPedido[];
      };
    } catch {
      return null;
    }
  };
  const draft = loadDraft();

  const [activeTab, setActiveTab] = useState("pedidos");
  const [step, setStep] = useState<number>(draft?.step ?? 0);
  const [caminhao, setCaminhao] = useState<CaminhaoState | null>(null);
  const [truckModalOpen, setTruckModalOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // Order state
  const [selectedCliente, setSelectedCliente] = useState<{ id: string; razao_social: string } | null>(draft?.selectedCliente ?? null);
  const [observacoes, setObservacoes] = useState<string>(draft?.observacoes ?? "");
  const [itens, setItens] = useState<ItemPedido[]>(draft?.itens ?? []);
  const [meusPedidos, setMeusPedidos] = useState<PedidoSincronizado[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  type PendingAction =
    | { kind: "draft-inc"; idx: number; descricao: string; novaQtd: number }
    | { kind: "draft-dec"; idx: number; descricao: string; novaQtd: number }
    | { kind: "draft-remove"; idx: number; descricao: string }
    | { kind: "saved-inc"; itemId: string; pedidoId: string; descricao: string; novaQtd: number }
    | { kind: "saved-dec"; itemId: string; pedidoId: string; descricao: string; novaQtd: number }
    | { kind: "saved-set"; itemId: string; pedidoId: string; descricao: string; qtdAtual: number; novaQtd: number }
    | { kind: "saved-remove"; itemId: string; pedidoId: string; descricao: string };
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const pendingTitle = "Confirmar alteração";
  const pendingDescription = (() => {
    if (!pendingAction) return "";
    if (pendingAction.kind === "draft-inc" || pendingAction.kind === "saved-inc")
      return `Adicionar 1 unidade ao item "${pendingAction.descricao}"?`;
    if (pendingAction.kind === "draft-dec" || pendingAction.kind === "saved-dec")
      return `Diminuir 1 unidade do item "${pendingAction.descricao}"?`;
    if (pendingAction.kind === "saved-set")
      return `Alterar a quantidade de "${pendingAction.descricao}" de ${pendingAction.qtdAtual} para ${pendingAction.novaQtd}?`;
    if (pendingAction.kind === "saved-remove")
      return `Excluir "${pendingAction.descricao}" do pedido sincronizado? Esta ação altera o pedido salvo na carreta.`;
    return `Excluir "${pendingAction.descricao}" do carrinho?`;
  })();
  const pendingIsDestructive =
    pendingAction?.kind === "draft-remove" || pendingAction?.kind === "saved-remove";

  const confirmPendingAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    if (action.kind === "draft-inc" || action.kind === "draft-dec") {
      handleUpdateQuantity(action.idx, action.novaQtd);
      toast.success("Quantidade atualizada");
    } else if (action.kind === "draft-remove") {
      setItens(prev => prev.filter((_, i) => i !== action.idx));
      toast.success("Item removido");
    } else if (
      action.kind === "saved-inc" ||
      action.kind === "saved-dec" ||
      action.kind === "saved-set"
    ) {
      await updateSavedItemQuantity(action.itemId, action.pedidoId, action.novaQtd);
    } else {
      await removeSavedItem(action.itemId, action.pedidoId);
    }
  };

  useEffect(() => {
    if (!isViaFornecedorUser(currentUser)) {
      navigate("/cd-selection");
      return;
    }
    fetchCaminhao();
    fetchMeusPedidos();
  }, []);

  // 🔔 Listener: dispara toast + bip quando o Compras precificar um pedido deste vendedor
  usePedidoPrecificadoListener(currentUser || null, () => {
    fetchMeusPedidos();
    setActiveTab("carrinho");
  });

  // Persiste rascunho do pedido a cada mudança
  useEffect(() => {
    if (!currentUser) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ step, selectedCliente, observacoes, itens })
      );
    } catch {
      /* quota exceeded — ignore */
    }
  }, [step, selectedCliente, observacoes, itens, currentUser]);


  useEffect(() => {
    const channel = supabase
      .channel("caminhao_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "caminhao_nuvem" }, () => {
        fetchCaminhao();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos_nuvem" }, () => {
        fetchMeusPedidos();
        fetchCaminhao();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "itens_pedido_nuvem" }, () => {
        fetchMeusPedidos();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [currentUser]);

  const fetchMeusPedidos = async () => {
    if (!currentUser) return;
    const { data, error } = await supabase
      .from("pedidos_nuvem")
      .select(`
        id, total, cubagem_total, status_transacao, created_at, cliente_id, previsao_entrega_dias,
        clientes_nuvem(razao_social, nome_fantasia, cnpj, endereco),
        itens_pedido_nuvem(
          id, quantidade, preco_unitario, subtotal, cubagem_item, nome_tabela,
          produto_id, tabela_preco_id,
          produtos_nuvem(descricao, codigo, unidade)
        )
      `)
      .eq("vendedor_nome", currentUser)
      .neq("status", "cancelado")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Erro ao buscar meus pedidos:", error);
      return;
    }

    const lista: PedidoSincronizado[] = (data || []).map((p: any) => {
      const itens: PedidoItemSync[] = (p.itens_pedido_nuvem || []).map((it: any) => ({
        id: it.id,
        descricao: it.produtos_nuvem?.descricao || "Produto",
        codigo: it.produtos_nuvem?.codigo || "—",
        unidade: it.produtos_nuvem?.unidade || "UN",
        nome_tabela: it.nome_tabela || "",
        quantidade: Number(it.quantidade || 0),
        preco_unitario: Number(it.preco_unitario || 0),
        subtotal: Number(it.subtotal || 0),
        cubagem_item: Number(it.cubagem_item || 0),
      }));
      return {
        id: p.id,
        cliente_id: p.cliente_id,
        cliente_nome: p.clientes_nuvem?.razao_social || "Cliente",
        cliente_fantasia: p.clientes_nuvem?.nome_fantasia || undefined,
        cliente_cnpj: p.clientes_nuvem?.cnpj || undefined,
        cliente_endereco: p.clientes_nuvem?.endereco || undefined,
        total: Number(p.total || 0),
        cubagem_total: Number(p.cubagem_total || 0),
        status_transacao: p.status_transacao || "AGUARDANDO_PRECO",
        created_at: p.created_at,
        qtd_itens: itens.reduce((acc, it) => acc + it.quantidade, 0),
        itens,
        previsao_entrega_dias: p.previsao_entrega_dias ?? null,
      };
    });
    setMeusPedidos(lista);
  };

  const recalcPedidoTotals = async (pedidoId: string) => {
    const { data: itens } = await supabase
      .from("itens_pedido_nuvem")
      .select("subtotal, cubagem_item")
      .eq("pedido_id", pedidoId);
    const total = (itens || []).reduce((acc, it: any) => acc + Number(it.subtotal || 0), 0);
    const cubagem_total = (itens || []).reduce((acc, it: any) => acc + Number(it.cubagem_item || 0), 0);
    await supabase
      .from("pedidos_nuvem")
      .update({ total, cubagem_total })
      .eq("id", pedidoId);
    return { total, cubagem_total, count: (itens || []).length };
  };

  const updateSavedItemQuantity = async (itemId: string, pedidoId: string, novaQtd: number) => {
    if (novaQtd < 1) return;
    try {
      // Busca preço unit + cubagem unitária do item atual
      const { data: it } = await supabase
        .from("itens_pedido_nuvem")
        .select("preco_unitario, cubagem_item, quantidade")
        .eq("id", itemId)
        .maybeSingle();
      if (!it) throw new Error("Item não encontrado");
      const precoUnit = Number(it.preco_unitario || 0);
      const qtdAtual = Number(it.quantidade || 1);
      const cubUnit = qtdAtual > 0 ? Number(it.cubagem_item || 0) / qtdAtual : 0;
      const { error } = await supabase
        .from("itens_pedido_nuvem")
        .update({
          quantidade: novaQtd,
          subtotal: precoUnit * novaQtd,
          cubagem_item: cubUnit * novaQtd,
        })
        .eq("id", itemId);
      if (error) throw error;
      await recalcPedidoTotals(pedidoId);
      toast.success("Quantidade atualizada");
      await fetchMeusPedidos();
      await fetchCaminhao();
    } catch (err) {
      console.error(err);
      toast.error("Erro ao atualizar quantidade");
    }
  };

  const removeSavedItem = async (itemId: string, pedidoId: string) => {
    try {
      const { error } = await supabase
        .from("itens_pedido_nuvem")
        .delete()
        .eq("id", itemId);
      if (error) throw error;
      const { count } = await recalcPedidoTotals(pedidoId);
      // Se ficou sem itens, exclui o pedido
      if (count === 0) {
        await supabase.from("pedidos_nuvem").delete().eq("id", pedidoId);
        toast.success("Item removido — pedido vazio excluído");
      } else {
        toast.success("Item removido do pedido");
      }
      await fetchMeusPedidos();
      await fetchCaminhao();
    } catch (err) {
      console.error(err);
      toast.error("Erro ao remover item");
    }
  };

  const handleAprovarVenda = async (pedido: PedidoSincronizado) => {
    // ⚠️ Trava: pedido aprovado NÃO vai direto para a Etapa 4.
    // Fica em AGUARDANDO_FECHAMENTO_CARGA até o vendedor sincronizar
    // a carreta Constellation (cubagem entre MIN_CUB e MAX_CUB).
    const { error } = await supabase
      .from("pedidos_nuvem")
      .update({
        status_transacao: "AGUARDANDO_FECHAMENTO_CARGA",
      })
      .eq("id", pedido.id);
    if (error) {
      toast.error("Erro ao aprovar venda");
      return;
    }
    toast.success(
      `Aprovado! Pedido reservado na carreta. Sincronize a carreta (${MIN_CUB.toFixed(2)}–${MAX_CUB.toFixed(2)} cub) para liberar Compras, Faturamento e Logística.`,
    );
    fetchMeusPedidos();
    fetchCaminhao();
  };

  const handleCancelarPedido = async (pedido: PedidoSincronizado) => {
    if (!confirm(`Confirmar cancelamento do orçamento de ${pedido.cliente_nome}?`)) return;
    const { error } = await supabase
      .from("pedidos_nuvem")
      .update({ status_transacao: "CANCELADO" })
      .eq("id", pedido.id);
    if (error) {
      toast.error("Erro ao cancelar");
      return;
    }
    toast.success("Pedido cancelado.");
    fetchMeusPedidos();
  };

  const handleGerarPDF = (pedido: PedidoSincronizado) => {
    const podeGerarPDF = ["PRECIFICADO", "AGUARDANDO_FECHAMENTO_CARGA", "VENDA_APROVADA"].includes(pedido.status_transacao);
    if (!podeGerarPDF) {
      toast.warning("O PDF fica disponível após a Fábrica confirmar os preços.");
      return;
    }
    try {
      gerarPedidoPDF({
        numero: pedido.id.slice(-8).toUpperCase(),
        data_emissao: new Date(),
        cliente: {
          razao_social: pedido.cliente_nome,
          nome_fantasia: pedido.cliente_fantasia,
          cnpj: pedido.cliente_cnpj,
          endereco: pedido.cliente_endereco,
        },
        vendedor_nome: currentUser,
        itens: pedido.itens.map((it) => ({
          codigo: it.codigo,
          descricao: it.descricao,
          unidade: it.unidade,
          quantidade: it.quantidade,
          preco_unitario: it.preco_unitario,
          subtotal: it.subtotal,
          cubagem_item: it.cubagem_item,
        })),
        total: pedido.total,
        cubagem_total: pedido.cubagem_total,
        desconto: 0,
      });
      toast.success("PDF gerado!");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao gerar PDF");
    }
  };

  const handleExcluirPedido = async (pedidoId: string) => {
    if (!confirm("Excluir este pedido da carreta? Esta ação não pode ser desfeita.")) return;
    setDeletingId(pedidoId);
    try {
      const { error: itensErr } = await supabase
        .from("itens_pedido_nuvem")
        .delete()
        .eq("pedido_id", pedidoId);
      if (itensErr) throw itensErr;

      const { error: pedErr } = await supabase
        .from("pedidos_nuvem")
        .delete()
        .eq("id", pedidoId);
      if (pedErr) throw pedErr;

      toast.success("Pedido excluído");
      await fetchMeusPedidos();
      await fetchCaminhao();
    } catch (err) {
      console.error(err);
      toast.error("Erro ao excluir pedido");
    } finally {
      setDeletingId(null);
    }
  };

  const fetchCaminhao = async () => {
    let { data } = await supabase
      .from("caminhao_nuvem")
      .select("*")
      .eq("status", "aberto")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!data) {
      const { data: newCaminhao } = await supabase
        .from("caminhao_nuvem")
        .insert({ capacidade_total: 55, cubagem_usada: 0, status: "aberto" })
        .select()
        .single();
      data = newCaminhao;
    }
    if (data) {
      // Recalcula a cubagem real a partir dos pedidos efetivamente salvos
      // para evitar "cubagem fantasma" quando pedidos foram apagados.
      const { data: pedidos } = await supabase
        .from("pedidos_nuvem")
        .select("cubagem_total")
        .neq("status", "cancelado");

      const cubagemReal = (pedidos || []).reduce(
        (acc, p: any) => acc + Number(p.cubagem_total || 0),
        0
      );

      const persisted = Number((data as any).cubagem_usada || 0);
      // Se houver divergência relevante, corrige a base.
      if (Math.abs(persisted - cubagemReal) > 0.0001) {
        await supabase
          .from("caminhao_nuvem")
          .update({ cubagem_usada: cubagemReal })
          .eq("id", (data as any).id);
        (data as any).cubagem_usada = cubagemReal;
      }

      const raw = (data as any).vendedores_confirmados;
      const list = Array.isArray(raw) ? raw : [];
      setCaminhao({ ...(data as any), vendedores_confirmados: list });
    }
  };

  // Carreta = orçamentos do próprio vendedor JÁ aprovados pelo cliente, aguardando fechamento do lote
  const MIN_CUB = 54.0;
  const MAX_CUB = 55.5;
  const meusPedidosCarreta = meusPedidos.filter(p =>
    ["AGUARDANDO_FECHAMENTO_CARGA", "VENDA_APROVADA", "PROGRAMADO_LOGISTICA", "LIBERADO_COLETA", "FATURADO"].includes(p.status_transacao)
  );
  const cubagemCarreta = meusPedidosCarreta.reduce((acc, p) => acc + p.cubagem_total, 0);
  const dentroFaixa = cubagemCarreta >= MIN_CUB && cubagemCarreta <= MAX_CUB;
  const excedeuCarreta = cubagemCarreta > MAX_CUB;

  // Cubagem disponível para um único orçamento em criação (limita um pedido a no máximo 1 carreta)
  const cubagemItensAtuais = itens.reduce((acc, i) => acc + i.cubagem_item, 0);
  const capacidade = caminhao?.capacidade_total || 55;
  const cubagemDisponivel = Math.max(MAX_CUB - cubagemItensAtuais, 0);

  // Regra: máximo 4 clientes distintos por região na mesma carreta
  const clientesPorRegiao = (() => {
    const map = new Map<string, Set<string>>();
    meusPedidosCarreta.forEach(p => {
      const reg = extractRegiao(p.cliente_endereco);
      if (!map.has(reg)) map.set(reg, new Set());
      map.get(reg)!.add(p.cliente_id);
    });
    return Array.from(map.entries())
      .map(([regiao, set]) => ({ regiao, count: set.size }))
      .sort((a, b) => b.count - a.count);
  })();
  const regioesExcedidas = clientesPorRegiao.filter(r => r.count > MAX_CLIENTES_POR_REGIAO);
  const regiaoBloqueia = regioesExcedidas.length > 0;


  const resetOrder = () => {
    setStep(0);
    setSelectedCliente(null);
    setObservacoes("");
    setItens([]);
    setActiveTab("pedidos");
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    fetchCaminhao();
    fetchMeusPedidos();
  };

  const handleUpdateQuantity = (idx: number, novaQtd: number) => {
    if (novaQtd < 1) return;
    setItens(prev => prev.map((item, i) => {
      if (i !== idx) return item;
      const cubUnit = item.cubagem_item / item.quantidade;
      return {
        ...item,
        quantidade: novaQtd,
        subtotal: item.preco_unitario * novaQtd,
        cubagem_item: cubUnit * novaQtd,
      };
    }));
  };

  const handleLiberarCarreta = async () => {
    if (!dentroFaixa || confirming) return;
    if (meusPedidosCarreta.length === 0) {
      toast.error("Nenhum pedido na carreta para liberar.");
      return;
    }
    if (regiaoBloqueia) {
      toast.error(
        `Limite excedido: máx. ${MAX_CLIENTES_POR_REGIAO} clientes por região. ` +
        regioesExcedidas.map(r => `${r.regiao} (${r.count})`).join(", "),
      );
      return;
    }
    setConfirming(true);
    try {
      // Só sincroniza pedidos que ainda estão aguardando fechamento da carga
      const aLiberar = meusPedidosCarreta.filter(
        p => p.status_transacao === "AGUARDANDO_FECHAMENTO_CARGA",
      );
      if (aLiberar.length === 0) {
        toast.warning("Nenhum pedido novo para sincronizar — a carreta já está liberada.");
        setConfirming(false);
        return;
      }
      const ids = aLiberar.map(p => p.id);
      const { error } = await supabase
        .from("pedidos_nuvem")
        .update({
          status_transacao: "VENDA_APROVADA",
          status_compras: "PENDENTE",
          status_logistica: "PENDENTE",
          status_faturamento: "PENDENTE",
          notificado_faturamento_em: new Date().toISOString(),
          notificado_faturamento_por: currentUser,
        })
        .in("id", ids)
        .eq("vendedor_nome", currentUser)
        .eq("status_transacao", "AGUARDANDO_FECHAMENTO_CARGA");
      if (error) throw error;

      aLiberar.forEach(p => {
        dispatchWebhook({
          evento: "ETAPA3_VENDA_APROVADA",
          pedido_id: p.id,
          vendedor: currentUser,
          vendedor_telefone: getTelefoneVendedor(currentUser),
          cliente: p.cliente_nome,
          valor_total: Number(Number(p.total).toFixed(2)),
          tabela: p.itens[0]?.nome_tabela ?? "",
        });
      });

      toast.success(`Carreta sincronizada! ${ids.length} pedido(s) enviado(s) em paralelo para Compras, Faturamento e Logística.`);

      setTruckModalOpen(false);
      await fetchMeusPedidos();
      await fetchCaminhao();
    } catch (err) {
      console.error(err);
      toast.error("Erro ao liberar carreta");
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AvisoBanner />
      <header className="sticky top-0 z-30 bg-card border-b px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/cd-selection")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground">Via Fornecedor</h1>
            <p className="text-xs text-muted-foreground">Estoque Nuvem — {currentUser}</p>
          </div>
          {caminhao && (
            <button
              onClick={() => { setTruckModalOpen(true); fetchMeusPedidos(); }}
              className="w-48 hidden sm:block hover:opacity-80 transition-opacity"
            >
              <TruckIndicator cubagem_usada={cubagemCarreta} capacidade_total={capacidade} />
            </button>
          )}
        </div>
      </header>

      {caminhao && (
        <div className="sm:hidden px-4 pt-3">
          <button onClick={() => { setTruckModalOpen(true); fetchMeusPedidos(); }} className="w-full text-left">
            <TruckIndicator cubagem_usada={cubagemCarreta} capacidade_total={capacidade} />
          </button>
        </div>
      )}

      <main className="max-w-2xl mx-auto p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="pedidos" className="gap-1.5 text-xs sm:text-sm">
              <ShoppingCart className="w-4 h-4" /> Novo Pedido
            </TabsTrigger>
            <TabsTrigger value="carrinho" className="gap-1.5 text-xs sm:text-sm relative">
              <ShoppingBasket className="w-4 h-4" /> Carrinho
              {itens.length > 0 && (
                <Badge className="ml-1 h-4 min-w-[16px] px-1 bg-amber-500 text-white text-[9px] border-0">
                  {itens.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="admin" className="gap-1.5 text-xs sm:text-sm">
              <Settings className="w-4 h-4" /> Upload
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pedidos" className="mt-4">
            <div className="flex gap-1 mb-6">
              {STEPS.map((s, i) => (
                <div key={s} className="flex-1">
                  <div className={`h-1.5 rounded-full ${i <= step ? 'bg-primary' : 'bg-muted'}`} />
                  <p className={`text-[10px] mt-1 text-center ${i === step ? 'text-primary font-medium' : 'text-muted-foreground'}`}>{s}</p>
                </div>
              ))}
            </div>

            {step === 0 && (
              <ClienteSelection onSelect={(c) => { setSelectedCliente(c); setStep(1); }} />
            )}
            {step === 1 && selectedCliente && (
              <PedidoCabecalho
                clienteNome={selectedCliente.razao_social}
                observacoes={observacoes}
                onChangeObs={setObservacoes}
                onNext={() => setStep(2)}
                onBack={() => setStep(0)}
              />
            )}
            {step === 2 && (
              <CatalogoProdutos
                itens={itens}
                onAddItem={(item) => setItens(prev => [...prev, item])}
                onNext={() => setStep(3)}
                onBack={() => setStep(1)}
                cubagemDisponivel={cubagemDisponivel}
              />
            )}
            {step === 3 && (
              <CarrinhoResumo
                itens={itens}
                onRemoveItem={(idx) => setItens(prev => prev.filter((_, i) => i !== idx))}
                onUpdateQuantity={handleUpdateQuantity}
                onNext={() => setStep(4)}
                onBack={() => setStep(2)}
                cubagemUsada={cubagemItensAtuais}
                cubagemCarreta={cubagemCarreta}
                capacidadeCaminhao={MAX_CUB}
              />
            )}
            {step === 4 && selectedCliente && (
              <Checkout
                clienteId={selectedCliente.id}
                clienteNome={selectedCliente.razao_social}
                vendedorNome={currentUser}
                observacoes={observacoes}
                itens={itens}
                onBack={() => setStep(3)}
                onComplete={resetOrder}
              />
            )}
          </TabsContent>

          <TabsContent value="carrinho" className="mt-4">
            <div className="space-y-4">
              <TruckIndicator
                cubagem_usada={cubagemCarreta}
                capacidade_total={capacidade}
              />

              <Card className="p-3 bg-muted/40 border-dashed">
                <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
                  Itens já <strong>enviados e sincronizados</strong> na carreta Constellation,
                  agrupados por pedido. Aqui você pode <strong>alterar a quantidade</strong> ou
                  <strong> excluir itens</strong> — para criar um novo orçamento, vá em <strong>Novo Pedido</strong>.
                </p>
              </Card>

              {meusPedidos.length === 0 ? (
                <Card className="p-8 text-center space-y-3">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-muted mx-auto">
                    <ShoppingBasket className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <p className="font-semibold text-foreground">Nenhum pedido sincronizado</p>
                  <p className="text-xs text-muted-foreground">
                    Use a aba <strong>Novo Pedido</strong> para criar um orçamento.
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {meusPedidos.map((p, pIdx) => {
                    const status = p.status_transacao;
                    const KNOWN_STATUSES = ["RASCUNHO_CARRETA", "AGUARDANDO_PRECO", "PRECIFICADO", "AGUARDANDO_FECHAMENTO_CARGA", "VENDA_APROVADA", "CANCELADO"];
                    const isUnknown = !KNOWN_STATUSES.includes(status);
                    const isRascunho = status === "RASCUNHO_CARRETA";
                    const isAguardando = status === "AGUARDANDO_PRECO";
                    const isPrecificado = status === "PRECIFICADO";
                    const isAguardandoCarga = status === "AGUARDANDO_FECHAMENTO_CARGA";
                    // Fallback seguro: status desconhecido (legado/ruído) é tratado como APROVADA
                    // para que Gerar PDF nunca desapareça por causa de um valor inesperado no banco.
                    const isAprovada = status === "VENDA_APROVADA" || isUnknown;
                    const isCancelado = status === "CANCELADO";
                    const podeEditar = isRascunho || isAguardando;

                    const statusBadge = (() => {
                      if (isRascunho) return { cls: "bg-slate-200 text-slate-700", icon: <Lock className="w-2.5 h-2.5" />, label: "Rascunho" };
                      if (isAguardando) return { cls: "bg-amber-100 text-amber-800", icon: <Clock className="w-2.5 h-2.5" />, label: "Aguardando Fábrica" };
                      if (isPrecificado) return { cls: "bg-blue-100 text-blue-800 animate-pulse", icon: <Sparkles className="w-2.5 h-2.5" />, label: "Disponível — Pronto" };
                      if (isAguardandoCarga) return { cls: "bg-indigo-100 text-indigo-800", icon: <Truck className="w-2.5 h-2.5" />, label: "Aguardando Fechamento da Carga" };
                      if (status === "VENDA_APROVADA") return { cls: "bg-emerald-100 text-emerald-800", icon: <ShoppingBag className="w-2.5 h-2.5" />, label: "Liberado para Logística" };
                      if (isCancelado) return { cls: "bg-slate-200 text-slate-600", icon: <XCircle className="w-2.5 h-2.5" />, label: "Cancelado" };
                      return { cls: "bg-amber-100 text-amber-800", icon: <FileText className="w-2.5 h-2.5" />, label: status };
                    })();


                    return (
                      <Card key={p.id} className={`p-3 space-y-3 ${isPrecificado ? "ring-2 ring-blue-400/60" : ""} ${isCancelado ? "opacity-60" : ""}`}>
                        <div className="border-b pb-2 space-y-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[10px] font-bold text-muted-foreground shrink-0">
                              #{meusPedidos.length - pIdx}
                            </span>
                            <p className="text-sm font-semibold text-foreground truncate flex-1 min-w-0">
                              {p.cliente_nome}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant="secondary" className={`h-5 px-1.5 text-[10px] gap-1 ${statusBadge.cls}`}>
                              {statusBadge.icon}
                              {statusBadge.label}
                            </Badge>
                            {(isPrecificado || isAguardandoCarga || isAprovada) && p.previsao_entrega_dias != null && (
                              <Badge variant="secondary" className="h-5 px-1.5 text-[10px] gap-1 bg-blue-50 text-blue-700 border border-blue-200">
                                <Clock className="w-2.5 h-2.5" />
                                {p.previsao_entrega_dias === 0
                                  ? "Pronto na fábrica"
                                  : p.previsao_entrega_dias === 1
                                  ? "Fábrica: 1 dia"
                                  : `Fábrica: ${p.previsao_entrega_dias} dias`}
                              </Badge>
                            )}
                          </div>
                        </div>

                        {p.itens.length === 0 ? (
                          <p className="text-xs text-muted-foreground italic px-1">
                            Pedido sem itens.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {p.itens.map((item) => (
                              <div key={item.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-muted/30">
                                <div className="flex-1 min-w-0">
                                  <p className="text-[13px] font-semibold text-foreground leading-tight">
                                    {item.descricao}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5">
                                    {isAguardando ? "Aguardando confirmação da fábrica" : `R$ ${item.preco_unitario.toFixed(2)} un.`}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">
                                    Subtotal: <strong className="text-foreground">R$ {item.subtotal.toFixed(2)}</strong>
                                  </p>
                                  <p className="text-[10px] text-amber-700">
                                    Cubagem: <strong>{item.cubagem_item.toFixed(4)}</strong>
                                    {item.quantidade > 0 && (
                                      <span className="text-muted-foreground"> ({(item.cubagem_item / item.quantidade).toFixed(4)} un.)</span>
                                    )}
                                  </p>
                                </div>
                                {podeEditar && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-6 w-6"
                                      disabled={item.quantidade <= 1}
                                      onClick={() =>
                                        setPendingAction({
                                          kind: "saved-dec",
                                          itemId: item.id,
                                          pedidoId: p.id,
                                          descricao: item.descricao,
                                          novaQtd: item.quantidade - 1,
                                        })
                                      }
                                    >
                                      <Minus className="w-2.5 h-2.5" />
                                    </Button>
                                    <EditableQty
                                      value={item.quantidade}
                                      onConfirm={(novaQtd) =>
                                        setPendingAction({
                                          kind: "saved-set",
                                          itemId: item.id,
                                          pedidoId: p.id,
                                          descricao: item.descricao,
                                          qtdAtual: item.quantidade,
                                          novaQtd,
                                        })
                                      }
                                    />
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-6 w-6"
                                      onClick={() =>
                                        setPendingAction({
                                          kind: "saved-inc",
                                          itemId: item.id,
                                          pedidoId: p.id,
                                          descricao: item.descricao,
                                          novaQtd: item.quantidade + 1,
                                        })
                                      }
                                    >
                                      <Plus className="w-2.5 h-2.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-6 w-6 hover:bg-destructive/10"
                                      onClick={() =>
                                        setPendingAction({
                                          kind: "saved-remove",
                                          itemId: item.id,
                                          pedidoId: p.id,
                                          descricao: item.descricao,
                                        })
                                      }
                                      aria-label="Excluir item"
                                    >
                                      <Trash2 className="w-3 h-3 text-destructive" />
                                    </Button>
                                  </div>
                                )}
                                {!podeEditar && (
                                  <span className="text-xs font-semibold text-foreground shrink-0">
                                    × {item.quantidade}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex justify-between items-center pt-2 border-t text-xs gap-2 flex-wrap">
                          <span className="text-muted-foreground">
                            {p.qtd_itens} unidade(s)
                          </span>
                          <div className="flex gap-3 flex-wrap justify-end">
                            <span className="text-amber-700">
                              Cubagem <strong>{p.cubagem_total.toFixed(4)}</strong>
                            </span>
                            <span>Total <strong className="text-foreground">R$ {p.total.toFixed(2)}</strong></span>
                          </div>
                        </div>

                        {isAguardando && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>📦 Aguardando fábrica confirmar disponibilidade. O PDF será liberado em seguida.</span>
                          </div>
                        )}

                        {/* AÇÕES — PDF + aprovação/cancelamento em PRECIFICADO */}
                        {isPrecificado && (
                          <div className="space-y-2 pt-2 border-t">
                            <Button
                              onClick={() => handleGerarPDF(p)}
                              variant="outline"
                              className="w-full border-blue-500 text-blue-700 hover:bg-blue-50 font-semibold"
                            >
                              <FileDown className="w-4 h-4 mr-2" />
                              📄 Baixar PDF para o Cliente
                            </Button>
                            <div className="grid grid-cols-2 gap-2">
                              <Button
                                onClick={() => handleAprovarVenda(p)}
                                className="w-full min-w-0 px-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                              >
                                <ThumbsUp className="w-4 h-4 mr-1.5 shrink-0" />
                                <span className="truncate">Aprovou</span>
                              </Button>
                              <Button
                                onClick={() => handleCancelarPedido(p)}
                                variant="outline"
                                className="w-full min-w-0 px-2 border-destructive text-destructive hover:bg-destructive/10 font-semibold"
                              >
                                <XCircle className="w-4 h-4 mr-1.5 shrink-0" />
                                <span className="truncate">Cancelou</span>
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* AÇÕES — PDF também disponível após aprovação/liberação */}
                        {isAprovada && (
                          <div className="space-y-2 pt-2 border-t">
                            <Button
                              onClick={() => handleGerarPDF(p)}
                              variant="outline"
                              className="w-full border-blue-500 text-blue-700 hover:bg-blue-50 font-semibold"
                            >
                              <FileDown className="w-4 h-4 mr-2" />
                              📄 Gerar PDF para o Cliente
                            </Button>
                          </div>
                        )}

                        {isAguardandoCarga && (
                          <div className="pt-2 border-t text-center text-xs text-indigo-700 font-semibold">
                            🚛 Aguardando completar a carreta para liberar à Logística
                          </div>
                        )}

                        {isAprovada && (
                          <div className="pt-2 border-t text-center text-xs text-emerald-700 font-semibold">
                            ✅ Liberado para Logística
                          </div>
                        )}
                      </Card>
                    );
                  })}

                  <Card className="p-4 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-muted-foreground">Total Sincronizado</p>
                      <p className="text-xl font-bold text-foreground">
                        R$ {meusPedidos.reduce((acc, p) => acc + p.total, 0).toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Cubagem Total</p>
                      <p className="text-lg font-semibold text-amber-700">
                        {meusPedidos.reduce((acc, p) => acc + p.cubagem_total, 0).toFixed(4)}
                      </p>
                    </div>
                  </Card>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="admin" className="mt-4">
            <AdminUpload />
          </TabsContent>
        </Tabs>
      </main>

      {/* Truck Status Modal — Vendedor confirma fim de seus pedidos */}
      <Dialog open={truckModalOpen} onOpenChange={setTruckModalOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-primary" />
              Carreta Constellation
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <TruckIndicator cubagem_usada={cubagemCarreta} capacidade_total={capacidade} />

            {/* Pedidos do representante já aprovados pelo cliente, aguardando despacho */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-primary" />
                <p className="text-sm font-semibold text-foreground">
                  Pedidos aprovados aguardando despacho ({meusPedidosCarreta.length})
                </p>
              </div>

              {meusPedidosCarreta.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  Nenhum pedido aprovado pelo cliente aguardando fechamento de carga. Quando o cliente aprovar um orçamento, ele aparece aqui.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {meusPedidosCarreta.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-start gap-2 p-2 rounded-md border bg-muted/30"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate text-foreground">
                          {p.cliente_nome}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {p.qtd_itens} item(ns) · R$ {p.total.toFixed(2)} · cub{" "}
                          {p.cubagem_total.toFixed(4)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Resumo individual */}
              <div className="grid grid-cols-3 gap-1.5 pt-3 border-t">
                <div className="rounded-md bg-primary/5 border border-primary/20 p-1.5 text-center min-w-0">
                  <p className="text-[9px] uppercase tracking-wide text-muted-foreground truncate">Pedidos</p>
                  <p className="text-xs sm:text-sm font-bold text-foreground tabular-nums">
                    {meusPedidosCarreta.length}
                  </p>
                </div>
                <div className="rounded-md bg-emerald-500/5 border border-emerald-500/20 p-1.5 text-center min-w-0">
                  <p className="text-[9px] uppercase tracking-wide text-muted-foreground truncate">Total R$</p>
                  <p className="text-xs sm:text-sm font-bold text-emerald-700 tabular-nums truncate">
                    {meusPedidosCarreta.reduce((acc, p) => acc + p.total, 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className={`rounded-md p-1.5 text-center border min-w-0 ${dentroFaixa ? "bg-emerald-500/5 border-emerald-500/30" : excedeuCarreta ? "bg-destructive/5 border-destructive/30" : "bg-amber-500/5 border-amber-500/20"}`}>
                  <p className="text-[9px] uppercase tracking-wide text-muted-foreground truncate">Cubagem</p>
                  <p className={`text-xs sm:text-sm font-bold tabular-nums truncate ${dentroFaixa ? "text-emerald-700" : excedeuCarreta ? "text-destructive" : "text-amber-700"}`}>
                    {cubagemCarreta.toFixed(2)}/{MAX_CUB.toFixed(2)}
                  </p>
                </div>
              </div>
            </Card>

            {/* Regra: máx. 4 clientes distintos por região */}
            {clientesPorRegiao.length > 0 && (
              <Card className={`p-3 border ${regiaoBloqueia ? "border-destructive/40 bg-destructive/5" : "border-emerald-500/30 bg-emerald-500/5"}`}>
                <p className={`text-xs font-semibold mb-2 ${regiaoBloqueia ? "text-destructive" : "text-emerald-800"}`}>
                  Clientes por região (máx. {MAX_CLIENTES_POR_REGIAO})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {clientesPorRegiao.map(r => {
                    const over = r.count > MAX_CLIENTES_POR_REGIAO;
                    return (
                      <Badge
                        key={r.regiao}
                        className={over
                          ? "bg-destructive hover:bg-destructive text-white"
                          : "bg-emerald-600 hover:bg-emerald-600 text-white"}
                      >
                        {r.regiao} · {r.count}
                      </Badge>
                    );
                  })}
                </div>
                {regiaoBloqueia && (
                  <p className="text-[11px] text-destructive mt-2">
                    Remova clientes da(s) região(ões) acima para liberar a carreta.
                  </p>
                )}
              </Card>
            )}

            <div className={`rounded-lg p-3 border ${dentroFaixa && !regiaoBloqueia ? "bg-emerald-500/5 border-emerald-500/30" : excedeuCarreta || regiaoBloqueia ? "bg-destructive/5 border-destructive/30" : "bg-amber-500/5 border-amber-500/30"}`}>
              <p className={`text-xs font-medium flex items-start gap-2 ${dentroFaixa && !regiaoBloqueia ? "text-emerald-800" : excedeuCarreta || regiaoBloqueia ? "text-destructive" : "text-amber-800"}`}>
                {dentroFaixa && !regiaoBloqueia ? (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 mt-0.5 shrink-0" />
                )}
                <span>
                  {regiaoBloqueia
                    ? `Bloqueado: máx. ${MAX_CLIENTES_POR_REGIAO} clientes por região.`
                    : dentroFaixa
                    ? `Carreta dentro da faixa (${MIN_CUB.toFixed(2)}–${MAX_CUB.toFixed(2)} cub). Pronta para despachar.`
                    : excedeuCarreta
                    ? `Carreta excedeu ${MAX_CUB.toFixed(2)} cub — cancele um pedido para liberar.`
                    : `Faltam ${(MIN_CUB - cubagemCarreta).toFixed(2)} cub para liberar (mínimo ${MIN_CUB.toFixed(2)}).`}
                </span>
              </p>
            </div>
          </div>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setTruckModalOpen(false)} className="w-full sm:flex-1">
              Fechar
            </Button>
            <Button
              onClick={handleLiberarCarreta}
              disabled={!dentroFaixa || confirming || meusPedidosCarreta.length === 0 || regiaoBloqueia}
              className="w-full sm:flex-1 bg-primary hover:bg-primary/90 disabled:opacity-50 text-xs sm:text-sm whitespace-normal h-auto py-2 leading-tight"
            >
              {dentroFaixa && !regiaoBloqueia ? (
                <CheckCircle2 className="w-4 h-4 mr-2 shrink-0" />
              ) : (
                <Lock className="w-4 h-4 mr-2 shrink-0" />
              )}
              <span className="text-left">
                {confirming
                  ? "Sincronizando..."
                  : (
                    <>
                      <span className="sm:hidden">Sincronizar Carreta</span>
                      <span className="hidden sm:inline">Sincronizar Carreta → Compras / Faturamento / Logística</span>
                    </>
                  )}
              </span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Carrinho flutuante — sempre acessível durante o fluxo de pedido */}
      {activeTab === "pedidos" && step >= 2 && step <= 4 && (
        <FloatingCart
          itens={itens}
          onRemoveItem={(idx) => setItens(prev => prev.filter((_, i) => i !== idx))}
          onUpdateQuantity={handleUpdateQuantity}
        />
      )}

      <AlertDialog
        open={!!pendingAction}
        onOpenChange={(open) => { if (!open) setPendingAction(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pendingTitle}</AlertDialogTitle>
            <AlertDialogDescription>{pendingDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmPendingAction}
              className={pendingIsDestructive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
            >
              {pendingIsDestructive ? "Excluir" : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ViaFornecedor;
