import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { authorizedUsers } from "@/data/users";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save, Trash2, Edit, Info, Upload, Image as ImageIcon, X, FileText, Lock, Unlock, History, Eye, Send } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Status = "rascunho" | "fechado";

type Demonstrativo = {
  id?: string;
  vendedor_nome: string;
  competencia: string;
  comissao: number;
  meta: number;
  outros_creditos: number;
  estornos: number;
  adiantamentos: number;
  emprestimos: number;
  vales: number;
  clientes_inadimplencia: number;
  gordura_negativa: number;
  premiacao_semana1: number;
  premiacao_semana2: number;
  premiacao_semana3: number;
  premiacao_semana4: number;
  observacoes: string;
  imagem_url?: string | null;
  obs_devolucoes?: string | null;
  imagem_devolucoes_url?: string | null;
  status?: Status;
  fechado_em?: string | null;
  fechado_por?: string | null;
};

const NON_REP_USERS = new Set([
  "Simioni123", "JB", "Ana", "Hudson", "Compras", "Logistica",
  "Faturamento", "Motorista", "Financeiro",
]);

const empty = (vendedor: string, competencia: string): Demonstrativo => ({
  vendedor_nome: vendedor,
  competencia,
  comissao: 0, meta: 0, outros_creditos: 0, estornos: 0,
  adiantamentos: 0, emprestimos: 0, vales: 0, clientes_inadimplencia: 0, gordura_negativa: 0,
  premiacao_semana1: 0, premiacao_semana2: 0, premiacao_semana3: 0, premiacao_semana4: 0,
  observacoes: "",
  imagem_url: null,
  obs_devolucoes: "",
  imagem_devolucoes_url: null,
  status: "rascunho",
  fechado_em: null,
  fechado_por: null,
});

const currentCompetencia = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const fmtBRL = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDateTime = (s?: string | null) => {
  if (!s) return "—";
  try { return new Date(s).toLocaleString("pt-BR"); } catch { return s; }
};

const representantes = Object.keys(authorizedUsers)
  .filter((u) => !NON_REP_USERS.has(u))
  .sort();

const DemonstrativoAdmin = () => {
  const currentUser = (typeof window !== "undefined" && sessionStorage.getItem("currentUser")) || "Financeiro";
  const [vendedor, setVendedor] = useState<string>(representantes[0] ?? "");
  const [competencia, setCompetencia] = useState<string>(currentCompetencia());
  const [form, setForm] = useState<Demonstrativo>(empty(representantes[0] ?? "", currentCompetencia()));
  const [list, setList] = useState<Demonstrativo[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingDev, setUploadingDev] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewDevUrl, setPreviewDevUrl] = useState<string | null>(null);

  // Histórico filters
  const [fRep, setFRep] = useState<string>("__all__");
  const [fAno, setFAno] = useState<string>("__all__");
  const [fMes, setFMes] = useState<string>("__all__");
  const [fStatus, setFStatus] = useState<string>("__all__");
  const [viewing, setViewing] = useState<Demonstrativo | null>(null);
  const [viewImg, setViewImg] = useState<string | null>(null);
  const [viewImgDev, setViewImgDev] = useState<string | null>(null);

  // Sincronização do mês
  const [syncCompetencia, setSyncCompetencia] = useState<string>(currentCompetencia());
  const [syncSelected, setSyncSelected] = useState<Set<string>>(new Set());
  const [syncing, setSyncing] = useState(false);

  const isFechado = form.status === "fechado";

  // Generate signed URL for preview whenever imagem_url changes
  useEffect(() => {
    let active = true;
    (async () => {
      if (!form.imagem_url) { setPreviewUrl(null); return; }
      const { data } = await supabase.storage
        .from("demonstrativos")
        .createSignedUrl(form.imagem_url, 3600);
      if (active) setPreviewUrl(data?.signedUrl ?? null);
    })();
    return () => { active = false; };
  }, [form.imagem_url]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!form.imagem_devolucoes_url) { setPreviewDevUrl(null); return; }
      const { data } = await supabase.storage
        .from("demonstrativos")
        .createSignedUrl(form.imagem_devolucoes_url, 3600);
      if (active) setPreviewDevUrl(data?.signedUrl ?? null);
    })();
    return () => { active = false; };
  }, [form.imagem_devolucoes_url]);

  // Signed URLs for "view" modal in histórico
  useEffect(() => {
    let active = true;
    (async () => {
      if (!viewing?.imagem_url) { setViewImg(null); return; }
      const { data } = await supabase.storage.from("demonstrativos").createSignedUrl(viewing.imagem_url, 3600);
      if (active) setViewImg(data?.signedUrl ?? null);
    })();
    return () => { active = false; };
  }, [viewing?.imagem_url]);
  useEffect(() => {
    let active = true;
    (async () => {
      if (!viewing?.imagem_devolucoes_url) { setViewImgDev(null); return; }
      const { data } = await supabase.storage.from("demonstrativos").createSignedUrl(viewing.imagem_devolucoes_url, 3600);
      if (active) setViewImgDev(data?.signedUrl ?? null);
    })();
    return () => { active = false; };
  }, [viewing?.imagem_devolucoes_url]);

  const handleUploadDev = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isFechado) { toast.error("Demonstrativo fechado. Reabra para editar."); return; }
    if (!vendedor || !competencia) { toast.error("Selecione representante e competência antes"); return; }
    setUploadingDev(true);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${vendedor.replace(/\s+/g, "_")}/devolucoes-${competencia}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("demonstrativos")
      .upload(path, file, { upsert: true, contentType: file.type });
    setUploadingDev(false);
    if (error) { toast.error("Erro no upload: " + error.message); return; }
    // Mantém histórico de imagens no bucket — não removemos a antiga
    setForm((p) => ({ ...p, imagem_devolucoes_url: path }));
    toast.success("Imagem de devoluções enviada");
  };

  const handleRemoveImageDev = async () => {
    if (isFechado) { toast.error("Demonstrativo fechado."); return; }
    if (!form.imagem_devolucoes_url) return;
    setForm((p) => ({ ...p, imagem_devolucoes_url: null }));
    toast.success("Imagem removida do registro (arquivo mantido no histórico)");
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isFechado) { toast.error("Demonstrativo fechado. Reabra para editar."); return; }
    if (!vendedor || !competencia) { toast.error("Selecione representante e competência antes"); return; }
    setUploading(true);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${vendedor.replace(/\s+/g, "_")}/${competencia}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("demonstrativos")
      .upload(path, file, { upsert: true, contentType: file.type });
    setUploading(false);
    if (error) { toast.error("Erro no upload: " + error.message); return; }
    // Mantém histórico de imagens no bucket
    setForm((p) => ({ ...p, imagem_url: path }));
    toast.success("Imagem enviada");
  };

  const handleRemoveImage = async () => {
    if (isFechado) { toast.error("Demonstrativo fechado."); return; }
    if (!form.imagem_url) return;
    setForm((p) => ({ ...p, imagem_url: null }));
    toast.success("Imagem removida do registro (arquivo mantido no histórico)");
  };

  const loadList = useCallback(async () => {
    const { data, error } = await supabase
      .from("demonstrativos")
      .select("*")
      .order("competencia", { ascending: false })
      .order("vendedor_nome", { ascending: true });
    if (error) {
      toast.error("Erro ao carregar demonstrativos");
      return;
    }
    setList((data as any) ?? []);
  }, []);

  useEffect(() => {
    loadList();

    const channel = supabase
      .channel("demonstrativos-admin-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "demonstrativos" },
        () => { loadList(); }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadList]);

  // Carrega registro existente quando troca vendedor/competencia
  useEffect(() => {
    if (!vendedor || !competencia) return;
    const found = list.find((d) => d.vendedor_nome === vendedor && d.competencia === competencia);
    setForm(found ?? empty(vendedor, competencia));
  }, [vendedor, competencia, list]);

  const setNum = (key: keyof Demonstrativo) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value.replace(",", ".")) || 0;
    setForm((p) => ({ ...p, [key]: v }));
  };

  const totalCreditos = useMemo(
    () => form.comissao + form.meta + form.outros_creditos + form.estornos,
    [form]
  );
  const totalDebitos = useMemo(
    () => form.adiantamentos + form.emprestimos + form.vales + form.clientes_inadimplencia + form.gordura_negativa,
    [form]
  );
  const totalPremiacao = useMemo(
    () => form.premiacao_semana1 + form.premiacao_semana2 + form.premiacao_semana3 + form.premiacao_semana4,
    [form]
  );
  const liquido = totalCreditos + totalPremiacao - totalDebitos;

  const handleSave = async () => {
    if (!vendedor || !competencia) { toast.error("Selecione representante e competência"); return; }
    if (isFechado) { toast.error("Demonstrativo fechado. Reabra antes de editar."); return; }
    setLoading(true);
    const payload: any = {
      ...form,
      vendedor_nome: vendedor,
      competencia,
      status: "rascunho",
      fechado_em: null,
      fechado_por: null,
    };
    delete payload.id;
    const { error } = await supabase
      .from("demonstrativos")
      .upsert(payload, { onConflict: "vendedor_nome,competencia" });
    setLoading(false);
    if (error) { toast.error("Erro ao salvar: " + error.message); return; }
    toast.success("Rascunho salvo");
    loadList();
  };

  const handleFechar = async () => {
    if (!form.id) { toast.error("Salve o rascunho antes de fechar."); return; }
    if (!confirm(`Fechar o mês ${competencia} de ${vendedor}? Após fechar, o demonstrativo será arquivado permanentemente e ficará visível ao representante.`)) return;
    setLoading(true);
    const { error } = await supabase
      .from("demonstrativos")
      .update({ status: "fechado", fechado_em: new Date().toISOString(), fechado_por: currentUser })
      .eq("id", form.id);
    setLoading(false);
    if (error) { toast.error("Erro ao fechar: " + error.message); return; }
    toast.success("Demonstrativo fechado e arquivado");
    loadList();
  };

  const handleReabrir = async (id?: string) => {
    const targetId = id ?? form.id;
    if (!targetId) return;
    if (!confirm("Reabrir este demonstrativo? Ele voltará para rascunho e poderá ser editado.")) return;
    const { error } = await supabase
      .from("demonstrativos")
      .update({ status: "rascunho" })
      .eq("id", targetId);
    if (error) { toast.error("Erro ao reabrir: " + error.message); return; }
    toast.success("Demonstrativo reaberto");
    loadList();
  };

  // ===== Sincronização do mês =====
  const syncRascunhos = useMemo(
    () => list.filter((d) => d.competencia === syncCompetencia && (d.status ?? "rascunho") === "rascunho"),
    [list, syncCompetencia]
  );
  const syncFechadosCount = useMemo(
    () => list.filter((d) => d.competencia === syncCompetencia && d.status === "fechado").length,
    [list, syncCompetencia]
  );
  const syncSemDemoCount = Math.max(0, representantes.length - syncRascunhos.length - syncFechadosCount);

  // Marca todos como selecionados sempre que a lista de rascunhos da competência mudar
  useEffect(() => {
    setSyncSelected(new Set(syncRascunhos.map((d) => d.id!).filter(Boolean)));
  }, [syncCompetencia, list]);

  const toggleSync = (id: string) => {
    setSyncSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleSincronizarMes = async () => {
    const ids = Array.from(syncSelected);
    if (!ids.length) { toast.error("Nenhum rascunho selecionado"); return; }
    if (!confirm(`Fechar e liberar ${ids.length} demonstrativo(s) de ${syncCompetencia}? Esta ação arquiva os dados permanentemente e libera aos representantes.`)) return;
    setSyncing(true);
    const { error, count } = await supabase
      .from("demonstrativos")
      .update({ status: "fechado", fechado_em: new Date().toISOString(), fechado_por: currentUser }, { count: "exact" })
      .in("id", ids)
      .eq("status", "rascunho");
    setSyncing(false);
    if (error) { toast.error("Erro ao sincronizar: " + error.message); return; }
    toast.success(`${count ?? ids.length} demonstrativo(s) enviado(s) aos representantes`);
    loadList();
  };

  const handleDelete = async (id?: string, status?: Status) => {
    if (!id) return;
    if (status === "fechado") { toast.error("Demonstrativo fechado não pode ser excluído. Reabra antes."); return; }
    if (!confirm("Excluir este rascunho?")) return;
    const { error } = await supabase.from("demonstrativos").delete().eq("id", id);
    if (error) { toast.error("Erro ao excluir"); return; }
    toast.success("Removido");
    loadList();
  };

  const handleEdit = (d: Demonstrativo) => {
    setVendedor(d.vendedor_nome);
    setCompetencia(d.competencia);
    setForm(d);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Filtros do histórico
  const anosDisponiveis = useMemo(() => {
    const s = new Set(list.map((d) => d.competencia.split("-")[0]));
    return Array.from(s).sort().reverse();
  }, [list]);

  const filtrados = useMemo(() => {
    return list.filter((d) => {
      if (fRep !== "__all__" && d.vendedor_nome !== fRep) return false;
      const [ano, mes] = d.competencia.split("-");
      if (fAno !== "__all__" && ano !== fAno) return false;
      if (fMes !== "__all__" && mes !== fMes) return false;
      if (fStatus !== "__all__" && (d.status ?? "rascunho") !== fStatus) return false;
      return true;
    });
  }, [list, fRep, fAno, fMes, fStatus]);

  const StatusBadge = ({ s }: { s?: Status }) => (
    s === "fechado"
      ? <Badge className="bg-green-600 hover:bg-green-600"><Lock className="w-3 h-3 mr-1" />Fechado</Badge>
      : <Badge variant="outline" className="border-amber-500 text-amber-700"><Unlock className="w-3 h-3 mr-1" />Rascunho</Badge>
  );

  return (
    <div className="space-y-6">
      <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 flex items-start gap-2">
        <Info className="w-4 h-4 text-primary mt-0.5" />
        <p className="text-xs sm:text-sm text-foreground">
          <strong>Arquivamento permanente:</strong> ao "Fechar mês", o demonstrativo é congelado e arquivado para sempre. O representante só vê meses fechados.
        </p>
      </div>

      <Tabs defaultValue="cadastro">
        <TabsList>
          <TabsTrigger value="cadastro"><Edit className="w-4 h-4 mr-2" />Cadastro</TabsTrigger>
          <TabsTrigger value="sincronizacao"><Send className="w-4 h-4 mr-2" />Sincronização do mês</TabsTrigger>
          <TabsTrigger value="historico"><History className="w-4 h-4 mr-2" />Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="sincronizacao" className="space-y-6 mt-4">
          <Card className="border-primary/40 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Send className="w-5 h-5 text-primary" /> Sincronização do mês
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-3 items-end">
                <div>
                  <Label>Competência</Label>
                  <Input
                    type="month"
                    value={syncCompetencia}
                    onChange={(e) => setSyncCompetencia(e.target.value)}
                  />
                </div>
                <div className="text-sm text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                  <span><strong className="text-amber-700">{syncRascunhos.length}</strong> rascunho(s) prontos</span>
                  <span><strong className="text-green-700">{syncFechadosCount}</strong> já fechado(s)</span>
                  <span><strong>{syncSemDemoCount}</strong> sem demonstrativo</span>
                </div>
              </div>

              {syncRascunhos.length > 0 ? (
                <div className="border rounded-md max-h-96 overflow-auto bg-background">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">
                          <Checkbox
                            checked={syncSelected.size === syncRascunhos.length && syncRascunhos.length > 0}
                            onCheckedChange={(c) => {
                              if (c) setSyncSelected(new Set(syncRascunhos.map((d) => d.id!)));
                              else setSyncSelected(new Set());
                            }}
                          />
                        </TableHead>
                        <TableHead>Representante</TableHead>
                        <TableHead className="text-right">Líquido</TableHead>
                        <TableHead className="w-16 text-center">Ver</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {syncRascunhos.map((d) => {
                        const liq =
                          (d.comissao + d.meta + d.outros_creditos + d.estornos) +
                          (d.premiacao_semana1 + d.premiacao_semana2 + d.premiacao_semana3 + d.premiacao_semana4) -
                          (d.adiantamentos + d.emprestimos + d.vales + d.clientes_inadimplencia + d.gordura_negativa);
                        return (
                          <TableRow key={d.id}>
                            <TableCell>
                              <Checkbox
                                checked={syncSelected.has(d.id!)}
                                onCheckedChange={() => toggleSync(d.id!)}
                              />
                            </TableCell>
                            <TableCell className="text-sm">{d.vendedor_nome}</TableCell>
                            <TableCell className="text-right font-medium">{fmtBRL(liq)}</TableCell>
                            <TableCell className="text-center">
                              <Button variant="ghost" size="sm" onClick={() => setViewing(d)} title="Visualizar demonstrativo">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">Nenhum rascunho pendente para esta competência.</p>
              )}

              <Button
                onClick={handleSincronizarMes}
                disabled={syncing || syncSelected.size === 0}
                className="w-full sm:w-auto"
                size="lg"
              >
                <Send className="w-4 h-4 mr-2" />
                {syncing ? "Sincronizando..." : `Sincronizar e enviar aos representantes (${syncSelected.size})`}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cadastro" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center justify-between gap-3 flex-wrap">
                <span>Cadastro de Demonstrativo</span>
                <div className="flex items-center gap-2">
                  <StatusBadge s={form.status} />
                  {form.status === "fechado" && (
                    <span className="text-xs text-muted-foreground">
                      Fechado em {fmtDateTime(form.fechado_em)} por {form.fechado_por ?? "—"}
                    </span>
                  )}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Representante</Label>
                  <Select value={vendedor} onValueChange={setVendedor}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {representantes.map((r) => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Competência (AAAA-MM)</Label>
                  <Input type="month" value={competencia} onChange={(e) => setCompetencia(e.target.value)} />
                </div>
              </div>

              <fieldset disabled={isFechado} className={isFechado ? "opacity-70" : ""}>
              <section>
                <h3 className="font-semibold text-green-700 mb-2">Créditos</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(["comissao","meta","outros_creditos","estornos"] as const).map((k) => (
                    <div key={k}>
                      <Label className="capitalize text-xs">{k.replace("_"," ")}</Label>
                      <Input type="number" step="0.01" value={form[k]} onChange={setNum(k)} />
                    </div>
                  ))}
                </div>
                <div className="text-sm mt-2">
                  <span>Total Créditos (inclui Premiação): <strong className="text-green-700">{fmtBRL(totalCreditos + totalPremiacao)}</strong></span>
                </div>
              </section>

              <section>
                <h3 className="font-semibold text-red-700 mb-2">Débitos</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {(["adiantamentos","emprestimos","vales","clientes_inadimplencia","gordura_negativa"] as const).map((k) => (
                    <div key={k}>
                      <Label className="capitalize text-xs">{k.replace("_"," ")}</Label>
                      <Input type="number" step="0.01" value={form[k]} onChange={setNum(k)} />
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Total Débitos: <strong>{fmtBRL(totalDebitos)}</strong></p>
              </section>

              <section>
                <h3 className="font-semibold text-amber-700 mb-2">Premiação Semanal</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {([1,2,3,4] as const).map((n) => (
                    <div key={n}>
                      <Label className="text-xs">{n}ª Semana</Label>
                      <Input type="number" step="0.01"
                        value={form[`premiacao_semana${n}` as const]}
                        onChange={setNum(`premiacao_semana${n}` as keyof Demonstrativo)} />
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Total Premiação: <strong>{fmtBRL(totalPremiacao)}</strong></p>
              </section>

              <section>
                <Label>Observações</Label>
                <Textarea rows={3} value={form.observacoes} onChange={(e) => setForm((p) => ({ ...p, observacoes: e.target.value }))} />
              </section>

              <section className="border-2 border-red-300 rounded-md p-3 bg-red-50/40 space-y-3">
                <h3 className="font-semibold text-red-700 flex items-center gap-2">
                  <FileText className="w-4 h-4" /> Devoluções e Descontos
                </h3>
                <div>
                  <Label className="text-xs">Observações sobre devoluções/descontos</Label>
                  <Textarea
                    rows={3}
                    placeholder="Ex.: 00185 - RENATO PICCA — NFE 050030 — Boleto 00112183 — Vencimento 29/01/2026 — R$ 518,12 em aberto..."
                    value={form.obs_devolucoes ?? ""}
                    onChange={(e) => setForm((p) => ({ ...p, obs_devolucoes: e.target.value }))}
                  />
                </div>
                <div>
                  <Label className="flex items-center gap-2 mb-2 text-xs">
                    <ImageIcon className="w-4 h-4" /> Imagem (comprovante de devolução/desconto)
                  </Label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex">
                      <input type="file" accept="image/*" className="hidden" onChange={handleUploadDev} disabled={uploadingDev || isFechado} />
                      <span className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-md border bg-background hover:bg-accent cursor-pointer">
                        <Upload className="w-4 h-4" />
                        {uploadingDev ? "Enviando..." : (form.imagem_devolucoes_url ? "Trocar imagem" : "Enviar imagem")}
                      </span>
                    </label>
                    {form.imagem_devolucoes_url && (
                      <Button variant="ghost" size="sm" onClick={handleRemoveImageDev} type="button">
                        <X className="w-4 h-4 mr-1" /> Remover
                      </Button>
                    )}
                  </div>
                  {previewDevUrl && (
                    <div className="mt-3">
                      <img src={previewDevUrl} alt="Pré-visualização devoluções" className="max-h-72 rounded-md border object-contain" />
                    </div>
                  )}
                </div>
              </section>

              <section className="border rounded-md p-3 bg-muted/30">
                <Label className="flex items-center gap-2 mb-2">
                  <ImageIcon className="w-4 h-4" /> Imagem do Demonstrativo (visível ao representante)
                </Label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex">
                    <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading || isFechado} />
                    <span className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-md border bg-background hover:bg-accent cursor-pointer">
                      <Upload className="w-4 h-4" />
                      {uploading ? "Enviando..." : (form.imagem_url ? "Trocar imagem" : "Enviar imagem")}
                    </span>
                  </label>
                  {form.imagem_url && (
                    <Button variant="ghost" size="sm" onClick={handleRemoveImage} type="button">
                      <X className="w-4 h-4 mr-1" /> Remover
                    </Button>
                  )}
                </div>
                {previewUrl && (
                  <div className="mt-3">
                    <img src={previewUrl} alt="Pré-visualização" className="max-h-72 rounded-md border object-contain" />
                  </div>
                )}
              </section>
              </fieldset>

              <div className="bg-primary/5 border border-primary/30 rounded-md p-3 flex items-center justify-between">
                <span className="font-medium">Líquido a Receber</span>
                <span className="text-xl font-bold text-primary">{fmtBRL(liquido)}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {!isFechado && (
                  <>
                    <Button onClick={handleSave} disabled={loading}>
                      <Save className="w-4 h-4 mr-2" />
                      {loading ? "Salvando..." : "Salvar rascunho"}
                    </Button>
                    <Button onClick={handleFechar} disabled={loading || !form.id} variant="default" className="bg-green-600 hover:bg-green-700">
                      <Lock className="w-4 h-4 mr-2" />
                      Fechar mês e arquivar
                    </Button>
                  </>
                )}
                {isFechado && (
                  <Button onClick={() => handleReabrir()} variant="outline">
                    <Unlock className="w-4 h-4 mr-2" />
                    Reabrir para edição
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historico" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2"><History className="w-5 h-5" /> Histórico de Demonstrativos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs">Representante</Label>
                  <Select value={fRep} onValueChange={setFRep}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value="__all__">Todos</SelectItem>
                      {representantes.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Ano</Label>
                  <Select value={fAno} onValueChange={setFAno}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">Todos</SelectItem>
                      {anosDisponiveis.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Mês</Label>
                  <Select value={fMes} onValueChange={setFMes}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">Todos</SelectItem>
                      {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((m) => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Status</Label>
                  <Select value={fStatus} onValueChange={setFStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">Todos</SelectItem>
                      <SelectItem value="rascunho">Rascunho</SelectItem>
                      <SelectItem value="fechado">Fechado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Competência</TableHead>
                      <TableHead>Representante</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Fechado em</TableHead>
                      <TableHead className="text-right">Créditos</TableHead>
                      <TableHead className="text-right">Débitos</TableHead>
                      <TableHead className="text-right">Premiação</TableHead>
                      <TableHead className="text-right">Líquido</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtrados.length === 0 && (
                      <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">Nenhum registro</TableCell></TableRow>
                    )}
                    {filtrados.map((d) => {
                      const c = d.comissao + d.meta + d.outros_creditos + d.estornos;
                      const db = d.adiantamentos + d.emprestimos + d.vales + d.clientes_inadimplencia + d.gordura_negativa;
                      const p = d.premiacao_semana1 + d.premiacao_semana2 + d.premiacao_semana3 + d.premiacao_semana4;
                      return (
                        <TableRow key={d.id}>
                          <TableCell>{d.competencia}</TableCell>
                          <TableCell className="max-w-[180px] truncate">{d.vendedor_nome}</TableCell>
                          <TableCell><StatusBadge s={d.status} /></TableCell>
                          <TableCell className="text-xs">{d.status === "fechado" ? fmtDateTime(d.fechado_em) : "—"}</TableCell>
                          <TableCell className="text-right text-green-700">{fmtBRL(c)}</TableCell>
                          <TableCell className="text-right text-red-700">{fmtBRL(db)}</TableCell>
                          <TableCell className="text-right text-amber-700">{fmtBRL(p)}</TableCell>
                          <TableCell className="text-right font-bold">{fmtBRL(c + p - db)}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" onClick={() => setViewing(d)} title="Ver"><Eye className="w-4 h-4" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(d)} title="Editar"><Edit className="w-4 h-4" /></Button>
                            {d.status === "fechado" ? (
                              <Button variant="ghost" size="sm" onClick={() => handleReabrir(d.id)} title="Reabrir"><Unlock className="w-4 h-4 text-amber-700" /></Button>
                            ) : (
                              <Button variant="ghost" size="sm" onClick={() => handleDelete(d.id, d.status)} title="Excluir"><Trash2 className="w-4 h-4 text-red-600" /></Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

        </TabsContent>
      </Tabs>

      <Dialog open={!!viewing} onOpenChange={(o) => { if (!o) setViewing(null); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 flex-wrap">
                  Visualizando — {viewing.vendedor_nome} / {viewing.competencia}{" "}
                  <StatusBadge s={viewing.status} />
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                {viewing.status === "fechado" && (
                  <p className="text-xs text-muted-foreground">Fechado em {fmtDateTime(viewing.fechado_em)} por {viewing.fechado_por ?? "—"}</p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>Comissão: <strong>{fmtBRL(viewing.comissao)}</strong></div>
                  <div>Meta: <strong>{fmtBRL(viewing.meta)}</strong></div>
                  <div>Outros: <strong>{fmtBRL(viewing.outros_creditos)}</strong></div>
                  <div>Estornos: <strong>{fmtBRL(viewing.estornos)}</strong></div>
                  <div>Adiantamentos: <strong>{fmtBRL(viewing.adiantamentos)}</strong></div>
                  <div>Empréstimos: <strong>{fmtBRL(viewing.emprestimos)}</strong></div>
                  <div>Vales: <strong>{fmtBRL(viewing.vales)}</strong></div>
                  <div>Inadimplência: <strong>{fmtBRL(viewing.clientes_inadimplencia)}</strong></div>
                  <div>Gordura Negativa: <strong>{fmtBRL(viewing.gordura_negativa)}</strong></div>
                  <div>Premiação: <strong>{fmtBRL(viewing.premiacao_semana1 + viewing.premiacao_semana2 + viewing.premiacao_semana3 + viewing.premiacao_semana4)}</strong></div>
                </div>
                {viewing.observacoes && (<div><strong>Observações:</strong><p className="whitespace-pre-wrap">{viewing.observacoes}</p></div>)}
                {viewing.obs_devolucoes && (<div><strong>Devoluções/Descontos:</strong><p className="whitespace-pre-wrap">{viewing.obs_devolucoes}</p></div>)}
                {viewImgDev && <img src={viewImgDev} alt="Devoluções" className="max-h-72 rounded border object-contain" />}
                {viewImg && <img src={viewImg} alt="Demonstrativo" className="max-h-96 rounded border object-contain" />}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DemonstrativoAdmin;
