import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShoppingCart, Inbox, FileSpreadsheet, Megaphone, Pencil, PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { isComprasUser } from "@/data/managers";
import InboxPedidos from "@/components/compras/InboxPedidos";
import GestaoCustos from "@/components/compras/GestaoCustos";
import CentralAvisos from "@/components/compras/CentralAvisos";
import GestaoCustosManual from "@/components/compras/GestaoCustosManual";
import LiberarColeta from "@/components/compras/LiberarColeta";
import { EnterpriseShell } from "@/components/enterprise/EnterpriseShell";
import { OperationsDashboard } from "@/components/enterprise/OperationsDashboard";
import { usePendingCounts } from "@/hooks/usePendingCounts";
import { TabBadge } from "@/components/ui/tab-badge";

const PainelCompras = () => {
  const navigate = useNavigate();
  const currentUser = sessionStorage.getItem("currentUser");
  const counts = usePendingCounts("compras");

  useEffect(() => {
    if (!currentUser || !isComprasUser(currentUser)) {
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
    <EnterpriseShell title="Painel de Compras" subtitle="Suprimentos, custos e liberação de cargas" onLogout={logout}>
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid h-auto w-full grid-cols-3 gap-1 bg-card p-1 shadow-card sm:grid-cols-6">
            <TabsTrigger value="overview" className="gap-2"><ShoppingCart className="w-4 h-4" /><span>Visão Geral</span></TabsTrigger>
            <TabsTrigger value="inbox" className="gap-2">
              <Inbox className="w-4 h-4" />
              <span className="hidden sm:inline">Solicitações</span>
              <span className="sm:hidden">Inbox</span>
              <TabBadge count={counts.comprasAguardando} />
            </TabsTrigger>
            <TabsTrigger value="liberar" className="gap-2">
              <PackageCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Dar Entrada e Liberar Coleta</span>
              <span className="sm:hidden">Entrada</span>
              <TabBadge count={counts.comprasLiberar} />
            </TabsTrigger>
            <TabsTrigger value="custos" className="gap-2">
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden sm:inline">Catálogo Base</span>
              <span className="sm:hidden">Catálogo</span>
            </TabsTrigger>
            <TabsTrigger value="custos-manual" className="gap-2">
              <Pencil className="w-4 h-4" />
              <span className="hidden sm:inline">Gestão de Custos</span>
              <span className="sm:hidden">Custos</span>
            </TabsTrigger>
            <TabsTrigger value="avisos" className="gap-2">
              <Megaphone className="w-4 h-4" />
              <span className="hidden sm:inline">Avisos</span>
              <span className="sm:hidden">Avisos</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><OperationsDashboard sector="compras" /></TabsContent>
          <TabsContent value="inbox"><InboxPedidos /></TabsContent>
          <TabsContent value="liberar"><LiberarColeta /></TabsContent>
          <TabsContent value="custos"><GestaoCustos /></TabsContent>
          <TabsContent value="custos-manual"><GestaoCustosManual /></TabsContent>
          <TabsContent value="avisos"><CentralAvisos /></TabsContent>
        </Tabs>
    </EnterpriseShell>
  );
};

export default PainelCompras;
