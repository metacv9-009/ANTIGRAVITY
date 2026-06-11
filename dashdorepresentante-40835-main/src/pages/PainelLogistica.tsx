import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Truck, PackageCheck, CalendarClock, PackageOpen, PackageSearch } from "lucide-react";
import { toast } from "sonner";
import { isLogisticaUser } from "@/data/managers";
import InboxLogistica from "@/components/logistica/InboxLogistica";
import { EnterpriseShell } from "@/components/enterprise/EnterpriseShell";
import { OperationsDashboard } from "@/components/enterprise/OperationsDashboard";
import { usePendingCounts } from "@/hooks/usePendingCounts";
import { TabBadge } from "@/components/ui/tab-badge";

const PainelLogistica = () => {
  const navigate = useNavigate();
  const currentUser = sessionStorage.getItem("currentUser");
  const counts = usePendingCounts("logistica");

  useEffect(() => {
    if (!currentUser || !isLogisticaUser(currentUser)) {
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
    <EnterpriseShell title="Painel de Logística" subtitle="Roteirização, programação e acompanhamento de entregas" onLogout={logout}>
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid h-auto w-full grid-cols-3 gap-1 bg-card p-1 shadow-card sm:grid-cols-5">
            <TabsTrigger value="overview" className="gap-2"><Truck className="w-4 h-4" />Visão Geral</TabsTrigger>
            <TabsTrigger value="aprovados" className="gap-2">
              <PackageCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Aguardando Programação</span>
              <span className="sm:hidden">Aprovados</span>
              <TabBadge count={counts.aguardando} />
            </TabsTrigger>
            <TabsTrigger value="programados" className="gap-2">
              <CalendarClock className="w-4 h-4" />
              Programados
              <TabBadge count={counts.programados} />
            </TabsTrigger>
            <TabsTrigger value="liberados" className="gap-2">
              <PackageOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Liberados p/ Coleta</span>
              <span className="sm:hidden">Coleta</span>
              <TabBadge count={counts.liberados} />
            </TabsTrigger>
            <TabsTrigger value="coletados" className="gap-2">
              <PackageSearch className="w-4 h-4" />
              Coletados
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><OperationsDashboard sector="logistica" /></TabsContent>
          <TabsContent value="aprovados">
            <InboxLogistica modo="VENDA_APROVADA" />
          </TabsContent>
          <TabsContent value="programados">
            <InboxLogistica modo="PROGRAMADO_LOGISTICA" />
          </TabsContent>
          <TabsContent value="liberados">
            <InboxLogistica modo="LIBERADO_COLETA" />
          </TabsContent>
          <TabsContent value="coletados">
            <InboxLogistica modo="MERCADORIA_COLETADA" />
          </TabsContent>
        </Tabs>
    </EnterpriseShell>
  );
};

export default PainelLogistica;
