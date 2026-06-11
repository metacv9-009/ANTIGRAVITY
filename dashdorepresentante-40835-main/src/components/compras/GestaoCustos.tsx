import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FileSpreadsheet, Package, CalendarClock, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { useUltimaAtualizacaoCustos } from "@/hooks/useUltimaAtualizacaoCustos";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";

const GestaoCustos = () => {
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [totalProdutos, setTotalProdutos] = useState(0);
  const ultimaAt = useUltimaAtualizacaoCustos();

  const carregarKpis = async () => {
    const { count } = await supabase.from("produtos_nuvem").select("*", { count: "exact", head: true });
    setTotalProdutos(count ?? 0);
  };

  useRealtimeRefresh({
    channelName: "gestao-custos-kpis",
    tables: ["produtos_nuvem"],
    onRefresh: carregarKpis,
    intervalMs: 20_000,
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error("Planilha vazia");
      const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      if (rows.length === 0) throw new Error("Sem linhas");

      // Validar headers obrigatórios (case-insensitive)
      const headers = Object.keys(rows[0]).map(h => h.toUpperCase().trim());
      const required = ["CODIGO", "DESCRICAO", "MARKUP", "CUBAGEM"];
      const missing = required.filter(r => !headers.includes(r));
      if (missing.length) throw new Error(`Colunas faltando: ${missing.join(", ")}. Esperado: ${required.join(", ")}`);

      const parseNum = (v: any): number => {
        if (typeof v === "number") return v;
        const s = String(v).replace("R$ ", "").replace(/\./g, "").replace(",", ".");
        return Number(s) || 0;
      };

      const lookup = (row: Record<string, any>, key: string) => {
        const k = Object.keys(row).find(h => h.toUpperCase().trim() === key);
        return k ? row[k] : undefined;
      };

      // Monta payload — UPSERT preserva custo_atual existente
      const payload = rows
        .map(row => {
          const codigo = String(lookup(row, "CODIGO") || "").trim();
          if (!codigo) return null;
          return {
            codigo,
            descricao: String(lookup(row, "DESCRICAO") || ""),
            markup_base: parseNum(lookup(row, "MARKUP")),
            cubagem: parseNum(lookup(row, "CUBAGEM")),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (payload.length === 0) throw new Error("Nenhum produto válido na planilha");

      // UPSERT em lotes
      const BATCH = 200;
      let total = 0;
      for (let i = 0; i < payload.length; i += BATCH) {
        const chunk = payload.slice(i, i + BATCH);
        const { error } = await supabase
          .from("produtos_nuvem")
          .upsert(chunk, { onConflict: "codigo" });
        if (error) throw error;
        total += chunk.length;
      }

      toast.success(`Upload concluído: ${total} produtos atualizados (custos preservados).`);
      await carregarKpis();
    } catch (err: any) {
      toast.error(err.message || "Erro no upload");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Excluir TODOS os produtos? Os custos atuais também serão perdidos.")) return;
    setDeleting(true);
    try {
      await supabase.from("produtos_nuvem").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      toast.success("Base de produtos zerada");
      await carregarKpis();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-primary/15"><CalendarClock className="w-5 h-5 text-primary" /></div>
            <p className="text-sm font-medium text-muted-foreground">Última Atualização de Custos</p>
          </div>
          <p className="text-2xl font-bold text-foreground">
            {ultimaAt ? new Date(ultimaAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—"}
          </p>
        </Card>
        <Card className="p-6 bg-gradient-to-br from-amber-500/10 to-amber-500/5 border-amber-500/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-amber-500/20"><Package className="w-5 h-5 text-amber-600" /></div>
            <p className="text-sm font-medium text-muted-foreground">Produtos Cadastrados</p>
          </div>
          <p className="text-2xl font-bold text-foreground">{totalProdutos.toLocaleString("pt-BR")}</p>
        </Card>
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-primary" />
          <h3 className="font-bold text-foreground">Catálogo Base (Excel)</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Envie a planilha do catálogo (XLSX) com EXATAMENTE 4 colunas:
          {" "}<code className="text-xs bg-muted px-1.5 py-0.5 rounded">CODIGO</code>,
          {" "}<code className="text-xs bg-muted px-1.5 py-0.5 rounded">DESCRICAO</code>,
          {" "}<code className="text-xs bg-muted px-1.5 py-0.5 rounded">MARKUP</code> (inteiro, ex: 150 = 150%) e
          {" "}<code className="text-xs bg-muted px-1.5 py-0.5 rounded">CUBAGEM</code>.
          O sistema faz UPSERT por código — os <strong>custos atuais</strong> (digitados na aba Gestão de Custos) são preservados.
        </p>
        <div className="flex flex-col md:flex-row gap-3">
          <label className="flex-1">
            <Input type="file" accept=".xlsx,.xls" onChange={handleUpload} disabled={uploading} className="cursor-pointer" />
          </label>
          <Button
            variant="outline"
            onClick={handleDelete}
            disabled={deleting}
            className="text-destructive border-destructive/50 hover:bg-destructive/10"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            {deleting ? "Excluindo..." : "Zerar Base"}
          </Button>
        </div>
        {uploading && (
          <p className="text-sm text-amber-600 font-medium animate-pulse flex items-center gap-2">
            <Upload className="w-4 h-4" /> Processando planilha...
          </p>
        )}
      </Card>
    </div>
  );
};

export default GestaoCustos;
