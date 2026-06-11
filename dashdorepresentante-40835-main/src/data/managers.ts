// Mapeamento de gerentes e suas equipes
export const managerTeams: Record<string, string[]> = {
  "Newton Gilbert Starck Filho": [
    "N.C.P 01 Pedro Vitor Rodrigues Sampaio",
    "N.C.P 13 Dilian Rogger",
    "N.C.P 14 Jennifer Caroline",
    "N.C.P 2 Tacio Ribeiro Moura",
    "N.C.P 5 Ivanna"
  ],
  "Marcelo Donisete Genda": [
    "M.G.P 01 Benito de Falchi Jr",
    "M.G.P 14 Mayara Souza",
    "M.G.P 15 Hilda Cristina Sequeiro Bello",
    "M.G.P 17 Alexandre Abrao",
    "M.G.P 18 Cleverson de Pieri Ribeiro da Silva",
    "M.G.P 19 Luciano Alves",
    "M.G.P 20 Guilherme Costa Perez",
    "M.G.P 21 Everaldo Dias Moreira"
  ],
  "Eduardo Prezia": [
    "E.P.P 6 Carlos Alexandre R. Kletelinger",
    "E.P.P 1 Luana Colombi Alves",
    "E.P.P 5 Gabriel da Silva Pecca"
  ],
  "Thiago Markunas de Freitas": [
    "T.M.P 04 Aretusa Marcia de Souza",
    "T.M.P 06 Nilton Almeida Alves"
  ],
  "Valter dos Santos Pereira": [
    "V.P.P 02 Antonio Marcos Gomes da Silva",
    "V.P.P 03 Bruno de Souza Monti",
    "V.P.P 05 Leidiane Figueiredo Gomes",
    "V.P.P 09 Carlos Alexandre de Oliveira Moraes"
  ],
  "Leonardo Lauro Ferrante Vairo": [
    "L.V.P 03 Jorge Luis de Aguiar",
    "L.V.P 12 Helio Paris Junior",
    "L.V.P 13 Wandercy Aparecido",
    "L.V.P 14 Alexandre Kusumoto Pinto",
    "L.V.P 15 Elaine Cristina de Oliveira"
  ],
  "Romero Soares Grangeiro da Silva": [
    "R.S.P 01 Jessica A. Alves Mendas"
  ],
  "Benilton Izidoro da Silva": [
    "B.I.P Alisson Vinicius Izidoro Marques"
  ],
  "Luiz Fernando de Souza": [
    "Reinan Santos Gomes",
    "Ray Nogueira da Silva",
    "Caio Vinicius Pereira Dias",
    "Gabriela Andrade de Santana",
    "Matheus Valetim Silva",
    "Diego de Medeiros dias Alves",
    "L.F.P 02 Clayton Moreira da Silva",
    "Marcos Eduardo Lira Nogimo",
    "Paulo Sergio Lobo Lagos Santis"
  ],
  "Ana": [
    "Reinan Santos Gomes",
    "Luan Lincoln Pereira Baptista",
    "Nikolas Ferreira Saltikiotis",
    "Felipe dos Anjos Gomes",
    "Ray Nogueira da Silva",
    "Romero Soares Grangeiro da Silva",
    "Diego de Medeiros dias Alves",
    "Lucas Fernando Pereira Dias"
  ],
  "Hudson": [
    "N.C.P 01 Pedro Vitor Rodrigues Sampaio",
    "N.C.P 13 Dilian Rogger",
    "N.C.P 14 Jennifer Caroline",
    "N.C.P 2 Tacio Ribeiro Moura",
    "N.C.P 5 Ivanna",
    "M.G.P 01 Benito de Falchi Jr",
    "M.G.P 14 Mayara Souza",
    "M.G.P 15 Hilda Cristina Sequeiro Bello",
    "M.G.P 17 Alexandre Abrao",
    "M.G.P 18 Cleverson de Pieri Ribeiro da Silva",
    "M.G.P 19 Luciano Alves",
    "M.G.P 20 Guilherme Costa Perez",
    "M.G.P 21 Everaldo Dias Moreira",
    "E.P.P 6 Carlos Alexandre R. Kletelinger",
    "E.P.P 1 Luana Colombi Alves",
    "E.P.P 5 Gabriel da Silva Pecca",
    "T.M.P 04 Aretusa Marcia de Souza",
    "T.M.P 06 Nilton Almeida Alves",
    "V.P.P 02 Antonio Marcos Gomes da Silva",
    "V.P.P 03 Bruno de Souza Monti",
    "V.P.P 05 Leidiane Figueiredo Gomes",
    "V.P.P 09 Carlos Alexandre de Oliveira Moraes",
    "L.V.P 03 Jorge Luis de Aguiar",
    "L.V.P 12 Helio Paris Junior",
    "L.V.P 13 Wandercy Aparecido",
    "L.V.P 14 Alexandre Kusumoto Pinto",
    "L.V.P 15 Elaine Cristina de Oliveira",
    "R.S.P 01 Jessica A. Alves Mendas",
    "B.I.P Alisson Vinicius Izidoro Marques",
    "Caio Vinicius Pereira Dias",
    "Gabriela Andrade de Santana",
    "Matheus Valetim Silva",
    "L.F.P 02 Clayton Moreira da Silva",
    "Marcos Eduardo Lira Nogimo",
    "Paulo Sergio Lobo Lagos Santis"
  ]
};

// Siglas das equipes por gerente
const teamPrefixes: Record<string, string> = {
  "Newton Gilbert Starck Filho": "N.C.P",
  "Marcelo Donisete Genda": "M.G.P",
  "Eduardo Prezia": "E.P.P",
  "Thiago Markunas de Freitas": "T.M.P",
  "Valter dos Santos Pereira": "V.P.P",
  "Leonardo Lauro Ferrante Vairo": "L.V.P",
  "Romero Soares Grangeiro da Silva": "R.S.P",
  "Benilton Izidoro da Silva": "B.I.P",
  "Luiz Fernando de Souza": "L.F.P",
  "Ana": "Back Office",
  "Hudson": "Back Office"
};

// Verifica se o usuário é um gerente
export const isManager = (userName: string): boolean => {
  return userName in managerTeams;
};

// Retorna a equipe do gerente
export const getManagerTeam = (managerName: string): string[] => {
  return managerTeams[managerName] || [];
};

// Retorna a sigla da equipe do gerente
export const getTeamPrefix = (managerName: string): string => {
  return teamPrefixes[managerName] || "Equipe";
};

// Verifica se o usuário é um gerente Back Office (não vende, só gerencia)
export const isBackOfficeManager = (userName: string): boolean => {
  return getTeamPrefix(userName) === "Back Office";
};

// Verifica se o usuário é Master (Super Admin)
export const isMasterUser = (userName: string): boolean => {
  return userName === "Simioni123" || userName === "JB";
};

// Verifica se o usuário tem acesso ao módulo Via Fornecedor
export const isViaFornecedorUser = (userName: string): boolean => {
  return userName === "Wanessa Josiane Fernandes Pereira" || userName === "Newton Gilbert Starck Filho";
};

// Verifica se o usuário é do setor de Compras (Sooraya)
export const isComprasUser = (userName: string): boolean => {
  return userName === "Compras";
};

// Verifica se o usuário é do setor de Logística
export const isLogisticaUser = (userName: string): boolean => {
  return userName === "Logistica";
};

// Verifica se o usuário é do setor de Faturamento
export const isFaturamentoUser = (userName: string): boolean => {
  return userName === "Faturamento";
};

// Verifica se o usuário é Motorista
export const isMotoristaUser = (userName: string): boolean => {
  return userName === "Motorista";
};

// Verifica se o usuário é do Financeiro
export const isFinanceiroUser = (userName: string): boolean => {
  return userName === "Financeiro";
};

