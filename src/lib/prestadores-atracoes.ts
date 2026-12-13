/**
 * Cliente de dados para "Encontrar" (mapa de prestadores aprovados) e
 * "Atrações" (grid de pontos turísticos gratuitos/pagos).
 *
 * A marketplace.api (agregando prestadores.api + backoffice.api) ainda não
 * expõe os endpoints que essas duas telas precisam — hoje ela só tem
 * `/api/destinos` e `/api/experiencias` (ver `src/lib/marketplace-api.ts`).
 * Checado o código-fonte disponível desse serviço: não existe
 * `/api/prestadores/mapa` nem `/api/atracoes` (grid geral, diferente do já
 * existente `getAtracoesPorPontoTuristico`).
 *
 * Por isso este arquivo expõe `fetchPrestadoresMapa`/`fetchAtracoes`
 * simulados, mas já na MESMA shape de contrato documentada no pedido do
 * produto — o mesmo `ItemEncontrado` serve tanto pra um prestador (pin no
 * mapa) quanto pra uma atração (card do grid). Isso é de propósito: quando o
 * backend real existir, basta trocar o corpo dessas duas funções por uma
 * chamada à marketplace.api, sem precisar tocar nos componentes que as
 * consomem (`/encontrar`, `/atracoes`, `PrestadoresMapa`).
 *
 * Categoria de serviço é PROPOSITALMENTE uma string livre
 * (`tipoServicoLivre`), sem enum fixo — decisão de produto: os próprios
 * prestadores vão preenchendo esse campo ao se cadastrar, então a UI nunca
 * pode travar numa lista fixa de categorias.
 */

export interface ItemEncontrado {
  id: string;
  prestadorNome: string;
  titulo: string;
  descricaoResumo: string;
  gratuito: boolean;
  /** Preço em reais — undefined/null quando `gratuito` é true. */
  preco?: number | null;
  /** Atributos livres (ex: { "duração": "2h", "nível": "fácil" }) — o prestador decide as chaves. */
  atributos: Record<string, string>;
  latitude: number;
  longitude: number;
  /** Categoria livre, preenchida pelo próprio prestador (ex: "hospedagem", "guia", "travessia", "evento", "atração gratuita") — sem enum fixo. */
  tipoServicoLivre: string;
  regiao: string;
}

function atraso(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const PRESTADORES_MOCK: ItemEncontrado[] = [
  {
    id: "prest-1",
    prestadorNome: "Pousada Recanto Verde",
    titulo: "Hospedagem com café da manhã incluso",
    descricaoResumo:
      "Pousada familiar a 15 min do centro, com piscina natural e café regional.",
    gratuito: false,
    preco: 380,
    atributos: { capacidade: "4 pessoas", categoria: "Pousada" },
    latitude: -21.1261,
    longitude: -56.4836,
    tipoServicoLivre: "hospedagem",
    regiao: "Bonito",
  },
  {
    id: "prest-2",
    prestadorNome: "Fernanda Lima — Guia Local",
    titulo: "Trilha guiada com certificação ICMBio",
    descricaoResumo:
      "Guia credenciada, grupos pequenos, foco em flutuação e observação de fauna.",
    gratuito: false,
    preco: 150,
    atributos: { idioma: "Português/Inglês", duração: "4h" },
    latitude: -21.1301,
    longitude: -56.4902,
    tipoServicoLivre: "guia",
    regiao: "Bonito",
  },
  {
    id: "prest-3",
    prestadorNome: "Travessia Rio Formoso",
    titulo: "Travessia de balsa até a trilha das cachoeiras",
    descricaoResumo:
      "Saídas a cada 30 min, colete salva-vidas incluso, acessível para cadeirantes.",
    gratuito: false,
    preco: 25,
    atributos: { duração: "15 min" },
    latitude: -21.1189,
    longitude: -56.4784,
    tipoServicoLivre: "travessia",
    regiao: "Bonito",
  },
  {
    id: "prest-4",
    prestadorNome: "Prefeitura de Bonito",
    titulo: "Mirante gratuito da Serra da Bodoquena",
    descricaoResumo:
      "Mirante público com vista panorâmica, sem custo de entrada.",
    gratuito: true,
    preco: null,
    atributos: { acessibilidade: "Parcial" },
    latitude: -21.1403,
    longitude: -56.4699,
    tipoServicoLivre: "atração gratuita",
    regiao: "Bonito",
  },
  {
    id: "prest-5",
    prestadorNome: "Festival de Inverno de Socorro",
    titulo: "Shows e feira gastronômica ao ar livre",
    descricaoResumo:
      "Evento sazonal (julho) com entrada gratuita, praça de alimentação paga.",
    gratuito: true,
    preco: null,
    atributos: { periodo: "Julho" },
    latitude: -22.5922,
    longitude: -46.5283,
    tipoServicoLivre: "evento",
    regiao: "Socorro",
  },
  {
    id: "prest-6",
    prestadorNome: "Hotel Fazenda Águas Claras",
    titulo: "Hospedagem com área de aventura inclusa",
    descricaoResumo:
      "Tirolesa, arvorismo e cavalgada inclusos na diária para hóspedes.",
    gratuito: false,
    preco: 420,
    atributos: { capacidade: "6 pessoas", categoria: "Hotel fazenda" },
    latitude: -22.588,
    longitude: -46.531,
    tipoServicoLivre: "hospedagem",
    regiao: "Socorro",
  },
  {
    id: "prest-7",
    prestadorNome: "Roberto Alves — Guia de Rapel",
    titulo: "Rapel na Cachoeira do Paraíso",
    descricaoResumo: "Equipamento certificado incluso, aulas para iniciantes.",
    gratuito: false,
    preco: 180,
    atributos: { nível: "Iniciante a avançado" },
    latitude: -22.276,
    longitude: -47.987,
    tipoServicoLivre: "guia",
    regiao: "Brotas",
  },
  {
    id: "prest-8",
    prestadorNome: "Projeto Tamar",
    titulo: "Visita educativa ao centro de reabilitação",
    descricaoResumo: "Entrada gratuita, contribuições são opcionais.",
    gratuito: true,
    preco: null,
    atributos: {},
    latitude: -23.4339,
    longitude: -45.0838,
    tipoServicoLivre: "atração gratuita",
    regiao: "Ubatuba",
  },
];

const ATRACOES_MOCK: ItemEncontrado[] = [
  ...PRESTADORES_MOCK.filter(
    (p) =>
      p.tipoServicoLivre === "atração gratuita" ||
      p.tipoServicoLivre === "evento",
  ),
  {
    id: "atr-1",
    prestadorNome: "Gruta do Lago Azul",
    titulo: "Gruta do Lago Azul",
    descricaoResumo:
      "Caverna com lago subterrâneo de águas azul-turquesa, visita guiada obrigatória.",
    gratuito: false,
    preco: 95,
    atributos: { duração: "1h" },
    latitude: -21.1711,
    longitude: -56.5214,
    tipoServicoLivre: "atração paga",
    regiao: "Bonito",
  },
  {
    id: "atr-2",
    prestadorNome: "Praça Central de Socorro",
    titulo: "Praça Central de Socorro",
    descricaoResumo: "Ponto de encontro histórico, acesso livre.",
    gratuito: true,
    preco: null,
    atributos: {},
    latitude: -22.5939,
    longitude: -46.5281,
    tipoServicoLivre: "atração gratuita",
    regiao: "Socorro",
  },
  {
    id: "atr-3",
    prestadorNome: "Cachoeira do Patrimônio",
    titulo: "Cachoeira do Patrimônio",
    descricaoResumo: "Trilha leve de 20 min, poço natural para banho.",
    gratuito: false,
    preco: 40,
    atributos: { duração: "30 min" },
    latitude: -22.2894,
    longitude: -47.9512,
    tipoServicoLivre: "atração paga",
    regiao: "Brotas",
  },
  {
    id: "atr-4",
    prestadorNome: "Praia Grande de Ubatuba",
    titulo: "Praia Grande de Ubatuba",
    descricaoResumo: "Acesso público, infraestrutura de bares e quiosques.",
    gratuito: true,
    preco: null,
    atributos: {},
    latitude: -23.4608,
    longitude: -45.0836,
    tipoServicoLivre: "atração gratuita",
    regiao: "Ubatuba",
  },
];

/**
 * GET /api/prestadores/mapa (futuro) — todos os prestadores aprovados, com
 * coordenadas, pra alimentar o mapa e a lista lateral de "Encontrar".
 */
export async function fetchPrestadoresMapa(): Promise<ItemEncontrado[]> {
  await atraso(10);
  return PRESTADORES_MOCK;
}

/**
 * GET /api/atracoes (futuro) — grid geral de atrações/pontos turísticos
 * (gratuitos e pagos), diferente do já existente
 * `getAtracoesPorPontoTuristico` (que é por ponto turístico específico).
 */
export async function fetchAtracoes(): Promise<ItemEncontrado[]> {
  await atraso(10);
  return ATRACOES_MOCK;
}

// ---------------------------------------------------------------------------
// Filtros (lógica pura, sem dependência de rede/DOM — testável isoladamente)
// ---------------------------------------------------------------------------

export interface FiltroEncontrado {
  /** Comparação case-insensitive e por substring contra `tipoServicoLivre` — não é um enum, é texto livre preenchido pelo prestador. */
  tipo?: string | undefined;
  regiao?: string | undefined;
  /** Quando true, mostra só itens gratuitos; quando false, só pagos; undefined mostra os dois. */
  somenteGratuito?: boolean | undefined;
  /** Busca textual livre contra título, nome do prestador e resumo. */
  busca?: string | undefined;
}

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function filtrarItensEncontrados(
  itens: ItemEncontrado[],
  filtro: FiltroEncontrado,
): ItemEncontrado[] {
  const tipoNormalizado = filtro.tipo ? normalizar(filtro.tipo) : undefined;
  const regiaoNormalizada = filtro.regiao
    ? normalizar(filtro.regiao)
    : undefined;
  const buscaNormalizada = filtro.busca ? normalizar(filtro.busca) : undefined;

  return itens.filter((item) => {
    if (
      tipoNormalizado &&
      !normalizar(item.tipoServicoLivre).includes(tipoNormalizado)
    ) {
      return false;
    }
    if (regiaoNormalizada && normalizar(item.regiao) !== regiaoNormalizada) {
      return false;
    }
    if (filtro.somenteGratuito === true && !item.gratuito) return false;
    if (filtro.somenteGratuito === false && item.gratuito) return false;
    if (buscaNormalizada) {
      const alvo = normalizar(
        `${item.titulo} ${item.prestadorNome} ${item.descricaoResumo}`,
      );
      if (!alvo.includes(buscaNormalizada)) return false;
    }
    return true;
  });
}

/** Lista as regiões distintas presentes num conjunto de itens, ordenadas alfabeticamente — alimenta o filtro por região sem depender de uma lista fixa. */
export function listarRegioes(itens: ItemEncontrado[]): string[] {
  return Array.from(new Set(itens.map((i) => i.regiao))).sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
}

/** Lista os tipos de serviço distintos presentes num conjunto de itens, ordenados alfabeticamente — alimenta o filtro por tipo sem depender de um enum fixo. */
export function listarTiposServico(itens: ItemEncontrado[]): string[] {
  return Array.from(new Set(itens.map((i) => i.tipoServicoLivre))).sort(
    (a, b) => a.localeCompare(b, "pt-BR"),
  );
}

export function formatarPreco(item: ItemEncontrado): string {
  if (item.gratuito || item.preco == null) return "Gratuito";
  return `R$ ${item.preco.toLocaleString("pt-BR")}`;
}
