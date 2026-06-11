import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { LogOut, RefreshCw } from "lucide-react";
import logo from "@/assets/grupo-alper-oficial.png.asset.json";

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
  onLogout: () => void;
  onRefresh?: () => void;
}

export const EnterpriseShell = ({ title, subtitle, children, onLogout, onRefresh }: Props) => (
  <div className="min-h-screen bg-background">
    <header className="border-b border-border bg-foreground text-background shadow-elevated">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-lg bg-background p-1.5">
            <img src={logo.url} alt="Grupo Alper" className="h-8 w-auto md:h-10" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold md:text-xl">{title}</h1>
            <p className="truncate text-[11px] text-background/70 md:text-xs">{subtitle}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onRefresh && (
            <Button variant="ghost" size="sm" onClick={onRefresh} className="text-background hover:bg-background/10 hover:text-background">
              <RefreshCw className="h-4 w-4 md:mr-2" /><span className="hidden md:inline">Atualizar</span>
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onLogout} className="text-background hover:bg-background/10 hover:text-background">
            <LogOut className="h-4 w-4 md:mr-2" /><span className="hidden md:inline">Sair</span>
          </Button>
        </div>
      </div>
    </header>
    <main className="mx-auto max-w-[1600px] px-4 py-5 md:px-6 md:py-6">{children}</main>
  </div>
);