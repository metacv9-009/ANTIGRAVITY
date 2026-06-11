/**
 * Motor de Calendário Semanal
 * Regra: a semana "vira" na terça-feira.
 * Semana 1: dia 1-7 (finaliza na terça após dia 7)
 * Semana 2: dia 8-14
 * Semana 3: dia 15-21
 * Semana 4: dia 22-25
 */

const getWeekBoundaries = (year: number, month: number) => {
  // Terça-feira após o último dia da semana = dia de virada
  // Semana finaliza quando a terça seguinte chega
  const findNextTuesday = (day: number): Date => {
    const date = new Date(year, month, day);
    // Se o dia cai numa terça (2), a virada é nesse dia
    // Senão, avança até a próxima terça
    while (date.getDay() !== 2) {
      date.setDate(date.getDate() + 1);
    }
    // A virada acontece no início da terça (00:00)
    date.setHours(0, 0, 0, 0);
    return date;
  };

  return [
    findNextTuesday(8),   // Semana 1 finaliza na primeira terça após dia 7
    findNextTuesday(15),  // Semana 2 finaliza na primeira terça após dia 14
    findNextTuesday(22),  // Semana 3 finaliza na primeira terça após dia 21
    findNextTuesday(26),  // Semana 4 finaliza na primeira terça após dia 25
  ];
};

/**
 * Retorna a semana atual do mês (1-4)
 */
export const getCurrentWeek = (now = new Date()): number => {
  const boundaries = getWeekBoundaries(now.getFullYear(), now.getMonth());

  for (let i = 0; i < boundaries.length; i++) {
    if (now < boundaries[i]) {
      return i + 1;
    }
  }
  // Após todas as semanas (final do mês), retorna 4
  return 4;
};

/**
 * Verifica se uma semana específica já foi finalizada (baseado na terça de virada)
 */
export const isWeekFinalized = (weekNumber: number, now = new Date()): boolean => {
  const boundaries = getWeekBoundaries(now.getFullYear(), now.getMonth());
  if (weekNumber < 1 || weekNumber > 4) return false;
  return now >= boundaries[weekNumber - 1];
};

/**
 * Retorna a chave do mês no formato 'MM-YYYY' (ex: '03-2026')
 */
export const getMonthKey = (now = new Date()): string => {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  return `${month}-${year}`;
};

/**
 * Retorna as datas de corte de cada semana para exibição
 */
export const getWeekCutoffDates = (now = new Date()): Date[] => {
  return getWeekBoundaries(now.getFullYear(), now.getMonth());
};
