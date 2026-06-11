/**
 * Utilitários para cálculo de dias úteis (excluindo sábados e domingos)
 * Usa o mês calendário completo (dia 1 ao último dia do mês).
 */

/** Zera horas/minutos/segundos para comparações seguras */
const startOfDay = (d: Date): Date =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Retorna o último dia do mês (28, 29, 30 ou 31) */
const getLastDayOfMonth = (year: number, month: number): number =>
  new Date(year, month + 1, 0).getDate();

/**
 * Calcula o total de dias úteis em um mês (dia 1 ao último dia)
 */
export const getBusinessDaysInMonth = (date: Date): number => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = startOfDay(new Date(year, month, 1));
  const lastDay = startOfDay(new Date(year, month, getLastDayOfMonth(year, month)));

  let businessDays = 0;
  const current = new Date(firstDay);

  while (current <= lastDay) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      businessDays++;
    }
    current.setDate(current.getDate() + 1);
  }

  return businessDays;
};

/**
 * Calcula os dias úteis restantes APÓS a data atual até o fim do mês.
 * Não inclui o dia atual (pois ele já é contado como decorrido).
 */
export const getRemainingBusinessDays = (date: Date): number => {
  const normalized = startOfDay(date);
  const year = normalized.getFullYear();
  const month = normalized.getMonth();
  const lastDay = startOfDay(new Date(year, month, getLastDayOfMonth(year, month)));

  if (normalized > lastDay) return 0;

  let remainingDays = 0;
  const current = new Date(normalized);
  current.setDate(current.getDate() + 1); // começa no dia seguinte

  while (current <= lastDay) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      remainingDays++;
    }
    current.setDate(current.getDate() + 1);
  }

  return remainingDays;
};

/**
 * Calcula os dias úteis já decorridos do início do mês até a data fornecida (inclusive)
 */
export const getElapsedBusinessDays = (date: Date = new Date()): number => {
  const normalized = startOfDay(date);
  const year = normalized.getFullYear();
  const month = normalized.getMonth();
  const firstDay = startOfDay(new Date(year, month, 1));
  const lastDay = startOfDay(new Date(year, month, getLastDayOfMonth(year, month)));
  const effectiveDate = normalized > lastDay ? lastDay : normalized;

  let elapsed = 0;
  const current = new Date(firstDay);

  while (current <= effectiveDate) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      elapsed++;
    }
    current.setDate(current.getDate() + 1);
  }

  return elapsed;
};

/**
 * Verifica se hoje é o último dia útil do mês
 */
export const isLastBusinessDay = (date: Date): boolean => {
  return getRemainingBusinessDays(date) === 0 && 
    startOfDay(date).getDay() !== 0 && 
    startOfDay(date).getDay() !== 6;
};
