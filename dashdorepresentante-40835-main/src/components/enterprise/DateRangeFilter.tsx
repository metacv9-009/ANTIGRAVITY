import { CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface DateRange { start: string; end: string }

export const defaultDateRange = (): DateRange => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const format = (date: Date) => date.toISOString().slice(0, 10);
  return { start: format(start), end: format(now) };
};

export const DateRangeFilter = ({ value, onChange }: { value: DateRange; onChange: (range: DateRange) => void }) => (
  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-card">
    <CalendarDays className="h-4 w-4 text-primary" />
    <span className="text-xs font-semibold text-muted-foreground">PERÍODO</span>
    <Input aria-label="Data inicial" type="date" value={value.start} onChange={(e) => onChange({ ...value, start: e.target.value })} className="h-8 w-[142px]" />
    <span className="text-xs text-muted-foreground">até</span>
    <Input aria-label="Data final" type="date" value={value.end} onChange={(e) => onChange({ ...value, end: e.target.value })} className="h-8 w-[142px]" />
  </div>
);