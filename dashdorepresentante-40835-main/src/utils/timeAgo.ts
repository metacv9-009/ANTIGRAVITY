/**
 * Formats a timestamp into a friendly "time ago" format.
 * Returns text, icon emoji, and className for styling.
 */
export const formatLastAccess = (timestamp: string | undefined): { text: string; icon: string; className: string } => {
  if (!timestamp) {
    return { text: "Nunca acessou", icon: "⚠️", className: "text-muted-foreground" };
  }

  const accessTime = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - accessTime.getTime();
  const diffMinutes = diffMs / (1000 * 60);
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  // Online agora (< 5 min)
  if (diffMinutes < 5) {
    return { text: "Online agora", icon: "🟢", className: "text-green-600" };
  }

  // Hoje
  if (accessTime.toDateString() === now.toDateString()) {
    const time = accessTime.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    return { text: `Hoje às ${time}`, icon: "🕒", className: "text-blue-600" };
  }

  // Ontem
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (accessTime.toDateString() === yesterday.toDateString()) {
    return { text: "Ontem", icon: "📅", className: "text-muted-foreground" };
  }

  // Menos de 7 dias
  if (diffDays < 7) {
    return { text: `Há ${Math.floor(diffDays)} dias`, icon: "🕒", className: "text-muted-foreground" };
  }

  // Mais de 7 dias
  const date = accessTime.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return { text: `Último em ${date}`, icon: "⚠️", className: "text-amber-600" };
};
