import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import CDSelection from "./pages/CDSelection";
import Dashboard from "./pages/Dashboard";
import ManagerDashboard from "./pages/ManagerDashboard";
import MasterDashboard from "./pages/MasterDashboard";
import EstoqueOnline from "./pages/EstoqueOnline";
import ViaFornecedor from "./pages/ViaFornecedor";
import PainelCompras from "./pages/PainelCompras";
import PainelLogistica from "./pages/PainelLogistica";
import PainelFaturamento from "./pages/PainelFaturamento";
import PainelMotorista from "./pages/PainelMotorista";
import Demonstrativo from "./pages/Demonstrativo";
import NotFound from "./pages/NotFound";
import DiretoriaDashboard from "./pages/DiretoriaDashboard";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/cd-selection" element={<CDSelection />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/manager-dashboard" element={<ManagerDashboard />} />
          <Route path="/master-dashboard" element={<MasterDashboard />} />
          <Route path="/estoque" element={<EstoqueOnline />} />
          <Route path="/via-fornecedor" element={<ViaFornecedor />} />
          <Route path="/painel-compras" element={<PainelCompras />} />
          <Route path="/painel-logistica" element={<PainelLogistica />} />
          <Route path="/painel-faturamento" element={<PainelFaturamento />} />
          <Route path="/painel-motorista" element={<PainelMotorista />} />
          <Route path="/demonstrativo" element={<Demonstrativo />} />
          <Route path="/diretoria" element={<DiretoriaDashboard />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
