import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface RankingItem {
  nome: string;
  value: number;
  formatted: string;
}

interface RankingListProps {
  title: string;
  icon: LucideIcon;
  items: RankingItem[];
  iconColor?: string;
}

const RankingList = ({ title, icon: Icon, items, iconColor = "text-primary" }: RankingListProps) => {
  return (
    <Card className="bg-card border-border h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Icon className={`h-5 w-5 ${iconColor}`} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {items.slice(0, 5).map((item, index) => (
            <div
              key={item.nome}
              className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
            >
              <div className="flex items-center gap-3">
                <span className={`
                  w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                  ${index === 0 ? 'bg-yellow-500 text-yellow-950' : 
                    index === 1 ? 'bg-gray-400 text-gray-900' : 
                    index === 2 ? 'bg-amber-600 text-amber-950' : 
                    'bg-muted text-muted-foreground'}
                `}>
                  {index + 1}
                </span>
                <span className="text-sm font-medium text-foreground truncate max-w-[140px]">
                  {item.nome.split(' ').slice(0, 2).join(' ')}
                </span>
              </div>
              <span className="text-sm font-semibold text-primary">
                {item.formatted}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default RankingList;
