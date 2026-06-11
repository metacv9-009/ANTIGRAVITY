import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TrendingUp, TrendingDown, Award, FileText, Wallet, Image as ImageIcon } from "lucide-react";

type Demonstrativo = {
  id: string;
  vendedor_nome: string;
  competencia: string;
  comissao: number; meta: number; outros_creditos: number; estornos: number;
  adiantamentos: number; emprestimos: number; vales: number; clientes_inadimplencia: number; gordura_negativa: number;
  premiacao_semana1: number; premiacao_semana2: number; premiacao_semana3: number; premiacao_semana4: number;
  observacoes: string;
  imagem_url?: string | null;
  obs_devolucoes?: string | null;
  imagem_devolucoes_url?: string | null;
  status?: string | null;
  fechado_em?: string | null;
};


const fmtBRL = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtCompetencia = (c: string) => {
  const [y, m] = c.split("-");
  const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  return `${meses[parseInt(m,10)-1]}/${y}`;
};

const DemonstrativoRepresentante = ({ user }: { user: string }) => {
  const [items, setItems] = useState<Demonstrativo[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [imgDevUrl, setImgDevUrl] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    const { data, error } = await supabase
      .from("demonstrativos")
      .select("*")
      .eq("vendedor_nome", user)
      .eq("status", "fechado")
      .order("competencia", { ascending: false });
    if (error) { toast.error("Erro ao carregar"); setLoading(false); return; }
    const arr = (data as any) ?? [];
    setItems(arr);
    setSelected((current) => current && arr.some((i: Demonstrativo) => i.competencia === current) ? current : (arr[0]?.competencia ?? ""));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    setLoading(true);
    loadItems();

    const channel = supabase
      .channel(`demonstrativos-rep-${user}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "demonstrativos" },
        () => { loadItems(); }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadItems, user]);


  const d = useMemo(() => items.find((i) => i.competencia === selected), [items, selected]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!d?.imagem_url) { setImgUrl(null); return; }
      const { data } = await supabase.storage
        .from("demonstrativos")
        .createSignedUrl(d.imagem_url, 3600);
      if (active) setImgUrl(data?.signedUrl ?? null);
    })();
    return () => { active = false; };
  }, [d?.imagem_url]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!d?.imagem_devolucoes_url) { setImgDevUrl(null); return; }
      const { data } = await supabase.storage
        .from("demonstrativos")
        .createSignedUrl(d.imagem_devolucoes_url, 3600);
      if (active) setImgDevUrl(data?.signedUrl ?? null);
    })();
    return () => { active = false; };
  }, [d?.imagem_devolucoes_url]);



  if (loading) return <div className="text-center text-muted-foreground py-12">Carregando...</div>;

  if (!items.length) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
          Ainda não há demonstrativos disponíveis para você.
        </CardContent>
      </Card>
    );
  }

  if (!d) return null;

  const creditos = [
    { label: "Comissão", v: d.comissao },
    { label: "Meta", v: d.meta },
    { label: "Outros", v: d.outros_creditos },
    { label: "Estornos", v: d.estornos },
  ];
  const debitos = [
    { label: "Adiantamentos", v: d.adiantamentos },
    { label: "Empréstimos", v: d.emprestimos },
    { label: "Vales", v: d.vales },
    { label: "Clientes (Inadimplência)", v: d.clientes_inadimplencia },
    { label: "Gordura Negativa", v: d.gordura_negativa },
  ];
  const premiacoes = [
    { label: "1ª Semana", v: d.premiacao_semana1 },
    { label: "2ª Semana", v: d.premiacao_semana2 },
    { label: "3ª Semana", v: d.premiacao_semana3 },
    { label: "4ª Semana", v: d.premiacao_semana4 },
  ];
  const totalC = creditos.reduce((s, x) => s + x.v, 0);
  const totalD = debitos.reduce((s, x) => s + x.v, 0);
  const totalP = premiacoes.reduce((s, x) => s + x.v, 0);
  const totalCreditosComPremiacao = totalC + totalP;
  const liquido = totalCreditosComPremiacao - totalD;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Competência</h2>
        <Select value={selected} onValueChange={setSelected}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            {items.map((i) => (
              <SelectItem key={i.competencia} value={i.competencia}>{fmtCompetencia(i.competencia)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Líquido a Receber - destaque */}
      <Card className="border-2 border-primary bg-gradient-to-br from-primary/10 to-primary/5">
        <CardContent className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Wallet className="w-10 h-10 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Líquido a Receber</p>
              <p className="text-xs text-muted-foreground">Referente a {fmtCompetencia(d.competencia)}</p>
              {d.fechado_em && (
                <p className="text-[10px] text-muted-foreground">Arquivado em {new Date(d.fechado_em).toLocaleDateString("pt-BR")}</p>
              )}
            </div>
          </div>
          <p className={`text-3xl font-bold ${liquido >= 0 ? "text-primary" : "text-red-600"}`}>{fmtBRL(liquido)}</p>

        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Créditos */}
        <Card className="border-green-500/40 bg-green-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-green-700">
              <TrendingUp className="w-5 h-5" /> Créditos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {creditos.map((c) => (
              <div key={c.label} className="flex justify-between text-sm py-1 border-b border-green-200/60 last:border-0">
                <span>{c.label}</span>
                <span className="font-medium">{fmtBRL(c.v)}</span>
              </div>
            ))}
            <div className="flex justify-between text-sm py-1 border-b border-green-200/60 text-green-800">
              <span>Premiação</span>
              <span className="font-semibold">{fmtBRL(totalP)}</span>
            </div>
            <div className="flex justify-between pt-2 mt-1 border-t border-green-300 font-bold text-green-800">
              <span>Total</span><span>{fmtBRL(totalCreditosComPremiacao)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Débitos */}
        <Card className="border-red-500/40 bg-red-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-red-700">
              <TrendingDown className="w-5 h-5" /> Débitos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {debitos.map((c) => (
              <div key={c.label} className="flex justify-between text-sm py-1 border-b border-red-200/60 last:border-0">
                <span>{c.label}</span>
                <span className="font-medium">{fmtBRL(c.v)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-2 mt-1 border-t border-red-300 font-bold text-red-800">
              <span>Total</span><span>{fmtBRL(totalD)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Premiação + Observações */}
      <Card className="border-amber-500/40 bg-amber-50/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 text-amber-700">
            <Award className="w-5 h-5" /> Premiações Semanais
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {premiacoes.map((p) => (
              <div key={p.label} className="bg-white rounded-md p-3 border border-amber-200">
                <p className="text-xs text-muted-foreground">{p.label}</p>
                <p className="font-semibold text-amber-800">{fmtBRL(p.v)}</p>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-3 mt-3 border-t border-amber-300 font-bold text-amber-800">
            <span>Total Premiação</span><span>{fmtBRL(totalP)}</span>
          </div>
        </CardContent>
      </Card>

      {d.observacoes && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-5 h-5" /> Observações
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{d.observacoes}</p>
          </CardContent>
        </Card>
      )}

      {(d.obs_devolucoes || imgDevUrl) && (
        <Card className="border-red-500/40 bg-red-50/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-red-700">
              <FileText className="w-5 h-5" /> Devoluções e Descontos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {d.obs_devolucoes && (
              <p className="text-sm whitespace-pre-wrap">{d.obs_devolucoes}</p>
            )}
            {imgDevUrl && (
              <a href={imgDevUrl} target="_blank" rel="noopener noreferrer">
                <img src={imgDevUrl} alt="Devoluções e descontos" className="w-full max-h-[600px] object-contain rounded-md border bg-white" />
              </a>
            )}
          </CardContent>
        </Card>
      )}
      {imgUrl && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ImageIcon className="w-5 h-5" /> Imagem do Demonstrativo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <a href={imgUrl} target="_blank" rel="noopener noreferrer">
              <img src={imgUrl} alt="Demonstrativo" className="w-full max-h-[600px] object-contain rounded-md border" />
            </a>
          </CardContent>
        </Card>
      )}
    </div>

  );
};

export default DemonstrativoRepresentante;
