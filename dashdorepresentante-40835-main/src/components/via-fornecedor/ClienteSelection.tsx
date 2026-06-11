import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface Cliente {
  id: string;
  razao_social: string;
  nome_fantasia: string | null;
  cnpj: string | null;
  endereco: string | null;
}

interface ClienteSelectionProps {
  onSelect: (cliente: Cliente) => void;
}

const ClienteSelection = ({ onSelect }: ClienteSelectionProps) => {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClientes = async () => {
      const { data, error } = await supabase.from("clientes_nuvem").select("*").order("razao_social");
      if (!error && data) setClientes(data);
      setLoading(false);
    };
    fetchClientes();
  }, []);

  const filtered = clientes.filter(c => {
    const term = search.toLowerCase();
    return c.razao_social.toLowerCase().includes(term) ||
      (c.cnpj && c.cnpj.includes(term)) ||
      (c.nome_fantasia && c.nome_fantasia.toLowerCase().includes(term));
  });

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por Razão Social ou CNPJ..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <User className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>Nenhum cliente encontrado</p>
          <p className="text-xs mt-1">Faça o upload da planilha de clientes primeiro</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
          {filtered.map(c => (
            <Card
              key={c.id}
              className="p-4 cursor-pointer hover:bg-accent/50 transition-colors"
              onClick={() => onSelect(c)}
            >
              <p className="font-medium text-sm text-foreground">{c.razao_social}</p>
              {c.nome_fantasia && <p className="text-xs text-muted-foreground">{c.nome_fantasia}</p>}
              {c.cnpj && <p className="text-xs text-muted-foreground mt-1">CNPJ: {c.cnpj}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClienteSelection;
