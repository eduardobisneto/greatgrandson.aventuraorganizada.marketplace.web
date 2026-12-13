/**
 * Loader minimalista do script da Google Maps JavaScript API, compartilhado
 * por qualquer componente de mapa do app (hoje: `MapaPrestadores`, usado em
 * `/encontrar`; pensado pra também ser reaproveitado por um futuro mapa do
 * roteiro dia a dia). Carrega o script uma única vez por sessão de página,
 * mesmo que vários componentes de mapa montem/desmontem.
 */

declare global {
  interface Window {
    google?: typeof google;
  }
}

let carregamentoEmAndamento: Promise<void> | null = null;

export function getGoogleMapsBrowserKey(): string {
  return (
    (import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"] as string | undefined) ??
    ""
  );
}

/** Resolve quando `window.google.maps` está disponível. Rejeita se não houver chave configurada ou o script falhar ao carregar. */
export function carregarGoogleMaps(): Promise<void> {
  const chave = getGoogleMapsBrowserKey();
  if (!chave) {
    return Promise.reject(
      new Error("VITE_GOOGLE_MAPS_BROWSER_KEY não configurada."),
    );
  }

  if (window.google?.maps) return Promise.resolve();
  if (carregamentoEmAndamento) return carregamentoEmAndamento;

  carregamentoEmAndamento = new Promise<void>((resolve, reject) => {
    const existente = document.querySelector<HTMLScriptElement>(
      "script[data-google-maps-loader]",
    );
    if (existente) {
      existente.addEventListener("load", () => resolve());
      existente.addEventListener("error", () =>
        reject(new Error("Falha ao carregar o script do Google Maps.")),
      );
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(chave)}&v=weekly`;
    script.async = true;
    script.dataset.googleMapsLoader = "true";
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () =>
      reject(new Error("Falha ao carregar o script do Google Maps.")),
    );
    document.head.appendChild(script);
  }).catch((err) => {
    carregamentoEmAndamento = null;
    throw err;
  });

  return carregamentoEmAndamento;
}
