import { describe, expect, it } from "vitest";

import {
  fetchAtracoes,
  fetchPrestadoresMapa,
  filtrarItensEncontrados,
  formatarPreco,
  listarRegioes,
  listarTiposServico,
  type ItemEncontrado,
} from "@/lib/prestadores-atracoes";

const ITEM_BASE: ItemEncontrado = {
  id: "1",
  prestadorNome: "Pousada Teste",
  titulo: "Hospedagem de Teste",
  descricaoResumo: "Resumo de teste",
  gratuito: false,
  preco: 100,
  atributos: {},
  latitude: 0,
  longitude: 0,
  tipoServicoLivre: "hospedagem",
  regiao: "Bonito",
};

function criarItens(overrides: Partial<ItemEncontrado>[]): ItemEncontrado[] {
  return overrides.map((o, i) => ({
    ...ITEM_BASE,
    id: `${i}`,
    ...o,
  }));
}

describe("filtrarItensEncontrados", () => {
  const itens = criarItens([
    { tipoServicoLivre: "hospedagem", regiao: "Bonito", gratuito: false },
    { tipoServicoLivre: "guia", regiao: "Bonito", gratuito: false },
    {
      tipoServicoLivre: "atração gratuita",
      regiao: "Socorro",
      gratuito: true,
      titulo: "Mirante Público",
      prestadorNome: "Prefeitura",
      descricaoResumo: "Vista panorâmica livre",
    },
  ]);

  it("retorna todos os itens quando nenhum filtro é passado", () => {
    expect(filtrarItensEncontrados(itens, {})).toHaveLength(3);
  });

  it("filtra por tipo de serviço (substring, case/acento insensível)", () => {
    const resultado = filtrarItensEncontrados(itens, { tipo: "GUIA" });
    expect(resultado).toHaveLength(1);
    expect(resultado[0]!.tipoServicoLivre).toBe("guia");
  });

  it("filtra por região (match exato, insensível a caixa)", () => {
    const resultado = filtrarItensEncontrados(itens, { regiao: "socorro" });
    expect(resultado).toHaveLength(1);
    expect(resultado[0]!.regiao).toBe("Socorro");
  });

  it("filtra somente gratuitos", () => {
    const resultado = filtrarItensEncontrados(itens, {
      somenteGratuito: true,
    });
    expect(resultado).toHaveLength(1);
    expect(resultado[0]!.gratuito).toBe(true);
  });

  it("filtra somente pagos", () => {
    const resultado = filtrarItensEncontrados(itens, {
      somenteGratuito: false,
    });
    expect(resultado).toHaveLength(2);
    expect(resultado.every((i) => !i.gratuito)).toBe(true);
  });

  it("filtra por busca textual no título, prestador e resumo, ignorando acentos", () => {
    expect(filtrarItensEncontrados(itens, { busca: "mirante" })).toHaveLength(
      1,
    );
    expect(
      filtrarItensEncontrados(itens, { busca: "PREFEITURA" }),
    ).toHaveLength(1);
    expect(
      filtrarItensEncontrados(itens, { busca: "panoramica" }),
    ).toHaveLength(1);
    expect(
      filtrarItensEncontrados(itens, { busca: "inexistente" }),
    ).toHaveLength(0);
  });

  it("combina múltiplos filtros (AND)", () => {
    const resultado = filtrarItensEncontrados(itens, {
      regiao: "Bonito",
      tipo: "hospedagem",
    });
    expect(resultado).toHaveLength(1);
    expect(resultado[0]!.id).toBe("0");
  });
});

describe("listarRegioes", () => {
  it("retorna regiões distintas, ordenadas alfabeticamente", () => {
    const itens = criarItens([
      { regiao: "Ubatuba" },
      { regiao: "Bonito" },
      { regiao: "Bonito" },
    ]);
    expect(listarRegioes(itens)).toEqual(["Bonito", "Ubatuba"]);
  });

  it("retorna lista vazia para conjunto vazio", () => {
    expect(listarRegioes([])).toEqual([]);
  });
});

describe("listarTiposServico", () => {
  it("retorna tipos distintos, ordenados alfabeticamente — sem depender de enum fixo", () => {
    const itens = criarItens([
      { tipoServicoLivre: "travessia" },
      { tipoServicoLivre: "guia" },
      { tipoServicoLivre: "guia" },
      { tipoServicoLivre: "qualquer-categoria-nova-do-prestador" },
    ]);
    expect(listarTiposServico(itens)).toEqual([
      "guia",
      "qualquer-categoria-nova-do-prestador",
      "travessia",
    ]);
  });
});

describe("formatarPreco", () => {
  it('retorna "Gratuito" quando gratuito é true', () => {
    expect(formatarPreco({ ...ITEM_BASE, gratuito: true, preco: null })).toBe(
      "Gratuito",
    );
  });

  it('retorna "Gratuito" quando preco é null/undefined mesmo se gratuito for false (defensivo)', () => {
    expect(formatarPreco({ ...ITEM_BASE, gratuito: false, preco: null })).toBe(
      "Gratuito",
    );
  });

  it("formata preço em reais no padrão brasileiro quando pago", () => {
    expect(formatarPreco({ ...ITEM_BASE, gratuito: false, preco: 1500 })).toBe(
      "R$ 1.500",
    );
  });
});

describe("fetchPrestadoresMapa / fetchAtracoes", () => {
  it("resolve com uma lista não vazia de prestadores respeitando o contrato ItemEncontrado", async () => {
    const itens = await fetchPrestadoresMapa();
    expect(itens.length).toBeGreaterThan(0);
    for (const item of itens) {
      expect(typeof item.id).toBe("string");
      expect(typeof item.prestadorNome).toBe("string");
      expect(typeof item.titulo).toBe("string");
      expect(typeof item.gratuito).toBe("boolean");
      expect(typeof item.latitude).toBe("number");
      expect(typeof item.longitude).toBe("number");
      expect(typeof item.tipoServicoLivre).toBe("string");
      expect(typeof item.regiao).toBe("string");
      if (item.gratuito) {
        expect(item.preco == null).toBe(true);
      }
    }
  });

  it("resolve com uma lista não vazia de atrações, incluindo gratuitas e pagas", async () => {
    const itens = await fetchAtracoes();
    expect(itens.some((i) => i.gratuito)).toBe(true);
    expect(itens.some((i) => !i.gratuito)).toBe(true);
  });
});
