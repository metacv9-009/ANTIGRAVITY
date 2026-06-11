import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { isFaturamentoUser } from "@/data/managers";
import InboxFaturamento from "@/components/faturamento/InboxFaturamento";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EnterpriseShell } from "@/components/enterprise/EnterpriseShell";
import { OperationsDashboard } from "@/components/enterprise/OperationsDashboard";
import { usePendingCounts } from "@/hooks/usePendingCounts";
import { TabBadge } from "@/components/ui/tab-badge";

const PainelFaturamento = () => {
  const navigate = useNavigate();
  const currentUser = sessionStorage.getItem("currentUser");
  const counts = usePendingCounts("faturamento");

  useEffect(() => {
    if (!currentUser || !isFaturamentoUser(currentUser)) {
      navigate("/");
    }
  }, [currentUser, navigate]);

  const logout = () => {
    sessionStorage.removeItem("currentUser");
    sessionStorage.removeItem("selectedCD");
    toast.success("Logout realizado");
    navigate("/");
  };

  if (!currentUser) return null;

  return (
    <EnterpriseShell title="Painel de Faturamento" subtitle="Documentos fiscais, produtividade e acompanhamento do ciclo" onLogout={logout}>
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 bg-card p-1 shadow-card">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="fila" className="gap-2">Fila de Faturamento<TabBadge count={counts.faturamentoFila} /></TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><OperationsDashboard sector="faturamento" /></TabsContent>
        <TabsContent value="fila"><InboxFaturamento /></TabsContent>
      </Tabs>
    </EnterpriseShell>
  );
};

export default PainelFaturamento;
