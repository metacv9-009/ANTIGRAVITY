import { useEffect, useMemo, useState } from "react";
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Boxes, CheckCircle2, Clock3, DollarSign, PackageCheck, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DateRangeFilter, DateRange, defaultDateRange } from "./DateRangeFilter";

type Sector = "compras" | "logistica" | "faturamento" | "diretoria";
interface Pedido { id: string; total: number | null; cubagem_total: number | null; status_transacao: string; status_compras: string; status_logistica: string; status_faturamento: string; created_at: string; programado_em: string | null; coletado_em: string | null; entregue_em: string | null }

const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const statusLabel: Record<string, string> = { AGUARDANDO_PRECO: "Aguardando", PRECIFICADO: "Precificado", VENDA_APROVADA: "Aprovado", FATURADO: "Faturado", LIBERADO_COLETA: "Liberado", EM_ROTA: "Em rota", ENTREGUE: "Entregue", CANCELADO: "Cancelado" };

export const OperationsDashboard = ({ sector }: { sector: Sector }) => {
  const [range, setRange] = useState<DateRange>(defaultDateRange);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carreta, setCarreta] = useState({ usada: 0, capacidade: 90 });

  useEffect(() => {
    const load = async () => {
      const end = `${range.end}T23:59:59.999Z`;
      const [{ data }, { data: truck }] = await Promise.all([
        supabase.from("pedidos_nuvem").select("id,total,cubagem_total,status_transacao,status_compras,status_logistica,status_faturamento,created_at,programado_em,coletado_em,entregue_em").gte("created_at", `${range.start}T00:00:00.000Z`).lte("created_at", end).order("created_at"),
        supabase.from("caminhao_nuvem").select("cubagem_usada,capacidade_total").limit(1).maybeSingle(),
      ]);
      setPedidos((data ?? []) as Pedido[]);
      if (truck) setCarreta({ usada: Number(truck.cubagem_usada ?? 0), capacidade: Number(truck.capacidade_total ?? 90) });
    };
    void load();
  }, [range]);

  const stats = useMemo(() => {
    const total = pedidos.reduce((a, p) => a + Number(p.total ?? 0), 0);
    const cubagem = pedidos.reduce((a, p) => a + Number(p.cubagem_total ?? 0), 0);
    const concluidos = pedidos.filter(p => p.status_transacao === "ENTREGUE").length;
    const cancelados = pedidos.filter(p => p.status_transacao === "CANCELADO").length;
    const tempos = pedidos.filter(p => p.entregue_em).map(p => (new Date(p.entregue_em as string).getTime() - new Date(p.created_at).getTime()) / 36e5);
    const tempoMedio = tempos.length ? tempos.reduce((a, b) => a + b, 0) / tempos.length : 0;
    return { total, cubagem, concluidos, cancelados, tempoMedio, taxa: pedidos.length ? concluidos / pedidos.length * 100 : 0 };
  }, [pedidos]);

  const chart = useMemo(() => Object.entries(pedidos.reduce<Record<string, number>>((acc, p) => {
    const key = statusLabel[p.status_transacao] ?? p.status_transacao.replace(/_/g, " "); acc[key] = (acc[key] ?? 0) + 1; return acc;
  }, {})).map(([etapa, quantidade]) => ({ etapa, quantidade })), [pedidos]);

  const cards = [
    { label: "Pedidos no período", value: pedidos.length.toString(), icon: Boxes },
    { label: "Valor movimentado", value: money(stats.total), icon: DollarSign },
    { label: "Cubagem movimentada", value: `${stats.cubagem.toFixed(2)} m³`, icon: Truck },
    { label: "Concluídos", value: stats.concluidos.toString(), icon: CheckCircle2 },
    { label: "Tempo médio do ciclo", value: `${stats.tempoMedio.toFixed(2)} h`, icon: Clock3 },
    { label: "Taxa de conclusão", value: `${stats.taxa.toFixed(2)}%`, icon: Activity },
  ];

  return <div className="space-y-5">
    <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Inteligência operacional</p><h2 className="text-2xl font-bold">Visão geral de {sector === "diretoria" ? "operações" : sector}</h2></div>
      <DateRangeFilter value={range} onChange={setRange} />
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map(({ label, value, icon: Icon }) => <Card key={label} className="border-t-4 border-t-primary p-4 shadow-card"><Icon className="mb-3 h-5 w-5 text-primary" /><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 break-words text-xl font-bold tabular-nums">{value}</p></Card>)}
    </div>
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <Card className="p-5"><div className="mb-4 flex items-center gap-2"><PackageCheck className="h-5 w-5 text-primary"/><h3 className="font-bold">Pipeline de pedidos</h3></div><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="etapa" tick={{fontSize:10}}/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="quantidade" fill="hsl(var(--primary))" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></Card>
      <Card className="p-5"><h3 className="font-bold">Carreta Constellation</h3><p className="mt-1 text-sm text-muted-foreground">Ocupação operacional atual</p><div className="my-8 text-center"><p className="text-4xl font-black text-primary">{carreta.usada.toFixed(2)} m³</p><p className="text-sm text-muted-foreground">de {carreta.capacidade.toFixed(2)} m³</p></div><Progress value={Math.min(100, carreta.capacidade ? carreta.usada / carreta.capacidade * 100 : 0)} className="h-3"/><div className="mt-4 flex justify-between text-sm"><span>Disponível</span><strong>{Math.max(0, carreta.capacidade - carreta.usada).toFixed(2)} m³</strong></div><div className="mt-3 rounded-md bg-muted p-3 text-xs text-muted-foreground">{stats.cancelados} cancelado(s) no período selecionado.</div></Card>
    </div>
  </div>;
};