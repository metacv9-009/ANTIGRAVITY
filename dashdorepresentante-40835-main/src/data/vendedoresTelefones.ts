// Mapa Nome do vendedor (exatamente como em users.ts) -> WhatsApp em formato E.164
export const vendedoresTelefones: Record<string, string> = {
  "Newton Gilbert Starck Filho": "+5513981195414",
  "Wanessa Josiane Fernandes Pereira": "+5513974061793",
};

export const getTelefoneVendedor = (nome: string): string =>
  vendedoresTelefones[nome] ?? "";
