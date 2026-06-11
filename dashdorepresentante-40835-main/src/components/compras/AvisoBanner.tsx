import { useState } from "react";
import { Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";

interface Aviso {
  id: string;
  mensagem: string;
  created_at: string;
}

const AvisoBanner = () => {
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const fetchUltimo = async () => {
    const { data } = await supabase
      .from("avisos_equipe")
      .select("id, mensagem, created_at")
      .eq("status_ativo", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setAviso(data ?? null);
  };

  useRealtimeRefresh({
    channelName: "avisos-equipe-banner",
    tables: ["avisos_equipe"],
    onRefresh: fetchUltimo,
    intervalMs: 20_000,
  });

  if (!aviso) return null;

  return (
    <div className="w-full bg-amber-500/95 text-amber-950 border-b border-amber-700 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center gap-3">
        <Megaphone className="w-5 h-5 shrink-0 animate-pulse" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide opacity-80">
            Aviso do Setor de Compras
          </p>
          <p className="text-sm font-semibold leading-snug break-words">
            {aviso.mensagem}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AvisoBanner;
