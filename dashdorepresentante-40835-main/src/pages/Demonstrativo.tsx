import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { isAdminFinanceiro } from "@/data/roles";
import { ArrowLeft, LogOut } from "lucide-react";
import { toast } from "sonner";
import DemonstrativoAdmin from "@/components/demonstrativo/DemonstrativoAdmin";
import DemonstrativoRepresentante from "@/components/demonstrativo/DemonstrativoRepresentante";

const Demonstrativo = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<string>("");

  useEffect(() => {
    const u = sessionStorage.getItem("currentUser");
    if (!u) {
      navigate("/");
      return;
    }
    setUser(u);
  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.clear();
    toast.success("Logout realizado");
    navigate("/");
  };

  if (!user) return null;

  const isAdmin = isAdminFinanceiro(user);

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border">
        <div className="w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-foreground">
              Demonstrativo {isAdmin ? "— Painel Financeiro" : "Mensal"}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {isAdmin ? "Gestão de holerites dos representantes" : `Olá, ${user}`}
            </p>
          </div>
          <div className="flex gap-2">
            {!isAdmin && (
              <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")}>
                <ArrowLeft className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Voltar</span>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-6xl">
        {isAdmin ? <DemonstrativoAdmin /> : <DemonstrativoRepresentante user={user} />}
      </main>
    </div>
  );
};

export default Demonstrativo;
