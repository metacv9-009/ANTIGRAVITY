import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Upload, FileSpreadsheet, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import * as XLSX from "xlsx";

const AdminUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadingClientes, setUploadingClientes] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletingClientes, setDeletingClientes] = useState(false);

  const handleProductUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data);

      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error("Planilha vazia");
      const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

      const priceColumns = Object.keys(rows[0] || {}).filter(k => k.toLowerCase().startsWith("tabela_"));

      await supabase.from("tabelas_preco").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("produtos_nuvem").delete().neq("id", "00000000-0000-0000-0000-000000000000");

      let prodCount = 0;
      let precoCount = 0;

      for (const row of rows) {
        const codigo = String(row.CODIGO || row.codigo || "").trim();
        if (!codigo) continue;

        const parseCubagemVal = (v: any) => {
          if (typeof v === "number") return v;
          const s = String(v).replace("R$ ", "").replace(/\./g, "").replace(",", ".");
          return Number(s) || 0;
        };

        const { data: prod, error } = await supabase.from("produtos_nuvem").insert({
          codigo,
          descricao: String(row.DESCRICAO || row.descricao || ""),
          custo_base: 0,
          markup_base: 0,
          cubagem: parseCubagemVal(row.CUBAGEM || row.cubagem || 0),
        }).select("id").single();

        if (error || !prod) continue;
        prodCount++;

        const parsePrice = (v: any): number => {
          if (typeof v === "number") return v;
          const s = String(v).replace("R$ ", "").replace(/\./g, "").replace(",", ".");
          return Number(s) || 0;
        };

        const precos = priceColumns
          .filter(col => parsePrice(row[col]) > 0)
          .map(col => ({
            produto_id: prod.id,
            nome_tabela: col.toLowerCase(),
            preco: parsePrice(row[col]),
          }));

        if (precos.length > 0) {
          await supabase.from("tabelas_preco").insert(precos);
          precoCount += precos.length;
        }
      }

      toast.success(`Upload concluído: ${prodCount} produtos, ${precoCount} preços`);
    } catch (err: any) {
      toast.error(err.message || "Erro no upload");
      console.error(err);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDeleteProducts = async () => {
    if (!window.confirm("Tem certeza que deseja excluir TODOS os produtos e tabelas de preço?")) return;
    setDeleting(true);
    try {
      const { error: priceError } = await supabase.from("tabelas_preco").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (priceError) throw priceError;
      const { error: prodError } = await supabase.from("produtos_nuvem").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (prodError) throw prodError;
      toast.success("Produtos e preços excluídos com sucesso");
    } catch (err: any) {
      toast.error(err.message || "Erro ao excluir produtos");
    } finally {
      setDeleting(false);
    }
  };

  const handleClientUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingClientes(true);

    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

      const clientes = rows.map(r => ({
        razao_social: String(r.razao_social || r.RAZAO_SOCIAL || r["Razão Social"] || ""),
        nome_fantasia: String(r.nome_fantasia || r.NOME_FANTASIA || r["Nome Fantasia"] || "") || null,
        cnpj: String(r.cnpj || r.CNPJ || "") || null,
        endereco: String(r.endereco || r.ENDERECO || r["Endereço"] || "") || null,
      })).filter(c => c.razao_social);

      if (clientes.length === 0) throw new Error("Nenhum cliente válido encontrado");

      await supabase.from("clientes_nuvem").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      const { error } = await supabase.from("clientes_nuvem").insert(clientes);
      if (error) throw error;

      toast.success(`${clientes.length} clientes importados`);
    } catch (err: any) {
      toast.error(err.message || "Erro no upload de clientes");
    } finally {
      setUploadingClientes(false);
      e.target.value = "";
    }
  };

  const handleDeleteClientes = async () => {
    if (!window.confirm("Tem certeza que deseja excluir TODOS os clientes?")) return;
    setDeletingClientes(true);
    try {
      const { error } = await supabase.from("clientes_nuvem").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (error) throw error;
      toast.success("Clientes excluídos com sucesso");
    } catch (err: any) {
      toast.error(err.message || "Erro ao excluir clientes");
    } finally {
      setDeletingClientes(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Upload Produtos (XLSX)</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Envie a planilha com colunas CODIGO, DESCRICAO, tabela_XX (preços) e CUBAGEM
        </p>
        <label className="block">
          <Input type="file" accept=".xlsx,.xls" onChange={handleProductUpload} disabled={uploading} className="cursor-pointer" />
        </label>
        {uploading && <p className="text-xs text-muted-foreground animate-pulse">Processando produtos...</p>}
        <Button variant="outline" size="sm" className="w-full text-destructive border-destructive/50 hover:bg-destructive/10" onClick={handleDeleteProducts} disabled={deleting}>
          <Trash2 className="w-4 h-4 mr-1" />
          {deleting ? "Excluindo..." : "Excluir Produtos"}
        </Button>
      </Card>

      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Upload Clientes (XLSX/CSV)</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Colunas: razao_social, nome_fantasia, cnpj, endereco
        </p>
        <label className="block">
          <Input type="file" accept=".xlsx,.xls,.csv" onChange={handleClientUpload} disabled={uploadingClientes} className="cursor-pointer" />
        </label>
        {uploadingClientes && <p className="text-xs text-muted-foreground animate-pulse">Processando clientes...</p>}
        <Button variant="outline" size="sm" className="w-full text-destructive border-destructive/50 hover:bg-destructive/10" onClick={handleDeleteClientes} disabled={deletingClientes}>
          <Trash2 className="w-4 h-4 mr-1" />
          {deletingClientes ? "Excluindo..." : "Excluir Clientes"}
        </Button>
      </Card>
    </div>
  );
};

export default AdminUpload;
