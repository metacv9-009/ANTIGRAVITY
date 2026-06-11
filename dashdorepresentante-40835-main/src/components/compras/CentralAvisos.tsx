import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Megaphone, Send, Trash2, Power } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { toast } from "sonner";

interface Aviso {
  id: string;
  mensagem: string;
  status_ativo: boolean;
  created_at: string;
}

const CentralAvisos = () => {
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const carregar = async () => {
    const { data } = await supabase
      .from("avisos_equipe")
      .select("*")
      .order("created_at", { ascending: false });
    setAvisos((data ?? []) as Aviso[]);
  };

  useRealtimeRefresh({
    channelName: "central-avisos",
    tables: ["avisos_equipe"],
    onRefresh: carregar,
    intervalMs: 20_000,
  });

  const publicar = async () => {
    if (!mensagem.trim()) {
      toast.error("Digite uma mensagem");
      return;
    }
    setEnviando(true);
    // Desativa anteriores
    await supabase.from("avisos_equipe").update({ status_ativo: false }).eq("status_ativo", true);
    const { error } = await supabase.from("avisos_equipe").insert({
      mensagem: mensagem.trim(),
      status_ativo: true,
    });
    setEnviando(false);
    if (error) {
      toast.error("Erro ao publicar: " + error.message);
      return;
    }
    toast.success("Aviso publicado!");
    setMensagem("");
    carregar();
  };

  const toggle = async (a: Aviso) => {
    if (!a.status_ativo) {
      await supabase.from("avisos_equipe").update({ status_ativo: false }).eq("status_ativo", true);
    }
    await supabase.from("avisos_equipe").update({ status_ativo: !a.status_ativo }).eq("id", a.id);
    carregar();
  };

  const excluir = async (id: string) => {
    if (!window.confirm("Excluir este aviso?")) return;
    await supabase.from("avisos_equipe").delete().eq("id", id);
    carregar();
  };

  const ativo = avisos.find(a => a.status_ativo);

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-amber-600" />
          <h3 className="font-bold text-foreground">Publicar Novo Aviso</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          O aviso será exibido como banner em destaque na tela "Via Fornecedor" dos vendedores. Apenas o último aviso publicado fica ativo.
        </p>
        <Textarea
          value={mensagem}
          onChange={e => setMensagem(e.target.value)}
          placeholder="Ex: Atenção: Bandejas de EPS sofrerão aumento de 5% na sexta-feira."
          rows={3}
          maxLength={500}
        />
        <div className="flex justify-between items-center">
          <span className="text-xs text-muted-foreground">{mensagem.length}/500</span>
          <Button onClick={publicar} disabled={enviando || !mensagem.trim()} className="bg-amber-600 hover:bg-amber-700">
            <Send className="w-4 h-4 mr-2" />
            {enviando ? "Publicando..." : "Publicar Aviso"}
          </Button>
        </div>
      </Card>

      {ativo && (
        <Card className="p-5 bg-amber-500/10 border-amber-500/40 border-2">
          <div className="flex items-start gap-3">
            <Megaphone className="w-5 h-5 text-amber-600 mt-0.5 animate-pulse" />
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400 mb-1">
                Aviso Ativo no momento
              </p>
              <p className="text-sm font-semibold text-foreground">{ativo.mensagem}</p>
            </div>
          </div>
        </Card>
      )}

      <div>
        <h3 className="font-bold text-foreground mb-3">Histórico de Avisos</h3>
        <div className="space-y-2">
          {avisos.length === 0 ? (
            <Card className="p-6 text-center text-muted-foreground text-sm">Nenhum aviso publicado ainda.</Card>
          ) : avisos.map(a => (
            <Card key={a.id} className="p-4 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {a.status_ativo ? (
                    <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white">Ativo</Badge>
                  ) : (
                    <Badge variant="secondary">Inativo</Badge>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {new Date(a.created_at).toLocaleString("pt-BR")}
                  </span>
                </div>
                <p className="text-sm text-foreground break-words">{a.mensagem}</p>
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <Button size="sm" variant="ghost" onClick={() => toggle(a)} title={a.status_ativo ? "Desativar" : "Ativar"}>
                  <Power className={`w-4 h-4 ${a.status_ativo ? "text-emerald-600" : "text-muted-foreground"}`} />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => excluir(a.id)} title="Excluir">
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CentralAvisos;
