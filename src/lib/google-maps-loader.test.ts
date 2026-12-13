import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("getGoogleMapsBrowserKey / carregarGoogleMaps", () => {
  const originalKey = import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"];

  afterEach(() => {
    import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"] = originalKey;
    vi.resetModules();
    delete (window as { google?: unknown }).google;
  });

  it("rejeita quando não há chave configurada", async () => {
    import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"] = "";
    vi.resetModules();
    const { carregarGoogleMaps } = await import("@/lib/google-maps-loader");
    await expect(carregarGoogleMaps()).rejects.toThrow(
      /VITE_GOOGLE_MAPS_BROWSER_KEY/,
    );
  });

  it("getGoogleMapsBrowserKey retorna a chave configurada", async () => {
    import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"] = "chave-de-teste";
    vi.resetModules();
    const { getGoogleMapsBrowserKey } =
      await import("@/lib/google-maps-loader");
    expect(getGoogleMapsBrowserKey()).toBe("chave-de-teste");
  });

  it("resolve imediatamente quando window.google.maps já existe", async () => {
    import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"] = "chave-de-teste";
    vi.resetModules();
    (window as unknown as { google: unknown }).google = { maps: {} };
    const { carregarGoogleMaps } = await import("@/lib/google-maps-loader");
    await expect(carregarGoogleMaps()).resolves.toBeUndefined();
  });
});

describe("carregarGoogleMaps — carregamento do script", () => {
  beforeEach(() => {
    document
      .querySelectorAll("script[data-google-maps-loader]")
      .forEach((el) => el.remove());
  });

  it("injeta exatamente um script no <head> com a chave na URL", async () => {
    import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"] = "chave-abc";
    vi.resetModules();
    const { carregarGoogleMaps } = await import("@/lib/google-maps-loader");

    const promessa = carregarGoogleMaps();
    const script = document.querySelector<HTMLScriptElement>(
      "script[data-google-maps-loader]",
    );
    expect(script).not.toBeNull();
    expect(script!.src).toContain("key=chave-abc");

    script!.dispatchEvent(new Event("load"));
    await expect(promessa).resolves.toBeUndefined();
  });
});
