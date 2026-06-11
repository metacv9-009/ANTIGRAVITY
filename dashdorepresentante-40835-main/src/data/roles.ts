export type UserRole = "ADMIN_FINANCEIRO" | "REPRESENTANTE";

export const getUserRole = (userName: string | null | undefined): UserRole => {
  if (userName === "Financeiro") return "ADMIN_FINANCEIRO";
  return "REPRESENTANTE";
};

export const isAdminFinanceiro = (userName: string | null | undefined) =>
  getUserRole(userName) === "ADMIN_FINANCEIRO";
