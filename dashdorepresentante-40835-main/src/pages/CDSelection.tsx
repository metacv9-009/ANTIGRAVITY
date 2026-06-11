import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, MapPin, LogOut, Star, Cog } from "lucide-react";
import { toast } from "sonner";
import { isManager, isMasterUser, isViaFornecedorUser } from "@/data/managers";

const VIA_FORNECEDOR_PASSWORD = "JB121827";

const CDSelection = () => {
  const navigate = useNavigate();
  const currentUser = sessionStorage.getItem("currentUser");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");

  if (!currentUser) {
    navigate("/");
    return null;
  }

  const handleCDSelection = (cd: "pg") => {
    sessionStorage.setItem("selectedCD", cd);
    if (isMasterUser(currentUser)) {
      navigate("/master-dashboard");
    } else if (isManager(currentUser)) {
      navigate("/manager-dashboard");
    } else {
      navigate("/dashboard");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("currentUser");
    sessionStorage.removeItem("selectedCD");
    toast.success("Logout realizado com sucesso");
    navigate("/");
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === VIA_FORNECEDOR_PASSWORD) {
      setPasswordOpen(false);
      setPasswordInput("");
      navigate("/via-fornecedor");
    } else {
      toast.error("Acesso negado");
      setPasswordInput("");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <Card className="p-8 shadow-2xl">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <Building2 className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Selecione o Centro de Distribuição
            </h1>
            <p className="text-muted-foreground">
              Bem-vindo(a), {currentUser}
            </p>
          </div>

          <div className={`grid grid-cols-1 ${isViaFornecedorUser(currentUser) ? 'md:grid-cols-2' : 'md:grid-cols-1'} gap-6 mb-6`}>
            <Card 
              className="relative p-8 cursor-pointer transition-all hover:shadow-xl hover:scale-105 border-2 border-primary shadow-lg ring-2 ring-primary/20"
              onClick={() => handleCDSelection("pg")}
            >
              <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gap-1 px-3 py-1">
                <Star className="w-3 h-3" />
                Principal
              </Badge>
              <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20">
                  <MapPin className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold text-foreground">CD Praia Grande (PG)</h2>
                <Button className="w-full" size="lg">
                  Acessar Dashboard
                </Button>
              </div>
            </Card>

            {isViaFornecedorUser(currentUser) && (
              <Card 
                className="p-8 cursor-pointer transition-all hover:shadow-xl hover:scale-105 border-2 hover:border-muted-foreground/40"
                onClick={() => setPasswordOpen(true)}
              >
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted">
                    <Cog className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground">Em desenvolvimento</h2>
                  <p className="text-sm text-muted-foreground">Módulo futuro</p>
                  <Button
                    className="w-full bg-slate-500 hover:bg-slate-600 text-white"
                    size="lg"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPasswordOpen(true);
                    }}
                  >
                    Acesso Restrito
                  </Button>
                </div>
              </Card>
            )}
          </div>

          <div className="text-center">
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </Card>
      </div>

      <Dialog open={passwordOpen} onOpenChange={(open) => {
        setPasswordOpen(open);
        if (!open) setPasswordInput("");
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Acesso Restrito</DialogTitle>
            <DialogDescription>
              Este módulo está em desenvolvimento. Informe a senha para continuar.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="restrict-password">Senha</Label>
              <Input
                id="restrict-password"
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPasswordOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Entrar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CDSelection;
