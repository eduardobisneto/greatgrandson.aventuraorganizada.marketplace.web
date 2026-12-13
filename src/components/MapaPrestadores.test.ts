import { describe, expect, it } from "vitest";

import { corDoPin } from "@/components/MapaPrestadores";

describe("corDoPin", () => {
  it("retorna sempre a mesma cor para o mesmo tipo de serviço (estável)", () => {
    expect(corDoPin("hospedagem")).toBe(corDoPin("hospedagem"));
    expect(corDoPin("guia")).toBe(corDoPin("guia"));
  });

  it("retorna uma cor hexadecimal válida", () => {
    expect(corDoPin("qualquer-categoria-nova")).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("não quebra com string vazia", () => {
    expect(corDoPin("")).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("tende a distribuir categorias diferentes em cores diferentes", () => {
    const cores = new Set(
      ["hospedagem", "guia", "travessia", "evento", "atração gratuita"].map(
        corDoPin,
      ),
    );
    expect(cores.size).toBeGreaterThan(1);
  });
});
