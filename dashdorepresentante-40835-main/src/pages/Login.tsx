import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { authorizedUsers } from "@/data/users";
import { isComprasUser, isLogisticaUser, isFaturamentoUser, isMotoristaUser, isFinanceiroUser } from "@/data/managers";
import { Lock, User } from "lucide-react";
import grupoAlperLogo from "@/assets/grupo-alper-logo.png";
import { supabase } from "@/integrations/supabase/client";

// Função para detectar tipo de dispositivo
const getDeviceInfo = (): string => {
  const userAgent = navigator.userAgent;
  if (/Mobile|Android|iPhone|iPad|iPod/.test(userAgent)) {
    return "Mobile";
  }
  return "Desktop";
};

// Função para registrar acesso no banco
const logAccess = async (userName: string) => {
  try {
    await supabase.from("access_logs").insert({
      user_name: userName,
      device_info: getDeviceInfo(),
    });
  } catch (error) {
    console.error("Erro ao registrar acesso:", error);
  }
};

const resolveAuthorizedUsername = (input: string): string | undefined => {
  const normalizedInput = input.trim().toLowerCase();
  return Object.keys(authorizedUsers).find(
    (userName) => userName.trim().toLowerCase() === normalizedInput,
  );
};

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simular um pequeno delay para melhor UX
    await new Promise((resolve) => setTimeout(resolve, 800));

    const normalizedUsername = username.trim().toLowerCase();
    if (normalizedUsername === "jbalper") {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: "jbalper@alper.local",
        password: password.trim(),
      });
      if (error || !data.user) {
        toast.error("Usuário ou senha incorretos");
        setIsLoading(false);
        return;
      }
      const { data: allowed } = await supabase.rpc("has_role", {
        _user_id: data.user.id,
        _role: "diretoria",
      });
      if (!allowed) {
        await supabase.auth.signOut();
        toast.error("Este usuário não possui acesso à Diretoria");
        setIsLoading(false);
        return;
      }
      await logAccess("JBAlper");
      sessionStorage.setItem("currentUser", "JBAlper");
      toast.success("Login realizado com sucesso!");
      navigate("/diretoria");
      setIsLoading(false);
      return;
    }

    const resolvedUsername = resolveAuthorizedUsername(username);
    const storedPassword = resolvedUsername ? authorizedUsers[resolvedUsername] : undefined;
    const cleanPassword = password.trim();

    if (resolvedUsername && storedPassword && storedPassword === cleanPassword) {
      // Registrar acesso no banco de dados
      await logAccess(resolvedUsername);
      
      sessionStorage.setItem("currentUser", resolvedUsername);
      toast.success("Login realizado com sucesso!");
      if (isComprasUser(resolvedUsername)) {
        navigate("/painel-compras");
      } else if (isLogisticaUser(resolvedUsername)) {
        navigate("/painel-logistica");
      } else if (isFaturamentoUser(resolvedUsername)) {
        navigate("/painel-faturamento");
      } else if (isMotoristaUser(resolvedUsername)) {
        navigate("/painel-motorista");
      } else if (isFinanceiroUser(resolvedUsername)) {
        navigate("/demonstrativo");
      } else {
        navigate("/cd-selection");
      }
    } else {
      toast.error("Usuário ou senha incorretos");
    }
    setIsLoading(false);
  };
  return <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4">
            <img src={grupoAlperLogo} alt="Grupo Alper" className="h-16" />
          </div>
          <h1 className="font-bold text-foreground mb-2 text-2xl py-0 mx-0 my-[15px] px-0">Dashboard Comercial</h1>
          <p className="text-muted-foreground font-bold">Entre com suas credenciais</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="username" className="text-sm font-medium">
              Usuário
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input id="username" type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="Digite seu nome completo" className="pl-10" required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-medium">
              Senha
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Digite sua senha" className="pl-10" required />
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
            {isLoading ? "Entrando..." : "Entrar"}
          </Button>
        </form>

        <p className="text-xs text-muted-foreground text-center mt-6">
          Acesso restrito à equipe comercial autorizada
        </p>
      </Card>
    </div>;
};
export default Login;