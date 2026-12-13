import { useEffect, useMemo, useRef, useState } from "react";

import type { ItemItinerario } from "@/lib/trip-plan";

/**
 * Mapa com o roteiro dia a dia, plotado em cima do Google Maps
 * (Maps JavaScript API). Pedido explícito do dono do produto: linhas
 * retas simples entre os pontos, na ordem em que aparecem no itinerário
 * — NÃO a Directions API (custo/complexidade), mesmo que as linhas
 * fiquem "meio bagunçadas" visualmente.
 *
 * Os itens só têm `endereco` (texto livre), sem lat/lng guardado — o
 * geocoding acontece no cliente via `google.maps.Geocoder`, com um
 * cache em memória (módulo) pra não geocodificar o mesmo endereço de
 * novo a cada troca de dia/render.
 */

const GOOGLE_MAPS_BROWSER_KEY = import.meta.env[
  "VITE_GOOGLE_MAPS_BROWSER_KEY"
] as string | undefined;

/** Paleta fixa, cicla se houver mais dias do que cores. */
const PALETA_CORES = [
  "#2563eb", // azul
  "#dc2626", // vermelho
  "#16a34a", // verde
  "#d97706", // âmbar
  "#9333ea", // roxo
  "#0891b2", // ciano
  "#db2777", // rosa
  "#65a30d", // oliva
];

function corDoDia(dia: number, diasOrdenados: number[]): string {
  const indice = diasOrdenados.indexOf(dia);
  return PALETA_CORES[indice % PALETA_CORES.length]!;
}

type LatLng = { lat: number; lng: number };

/**
 * Cache em memória, no nível do módulo — sobrevive a troca de dia/re-render
 * do componente, mas não a um reload de página (não precisa: geocoding é
 * rápido e gratuito dentro da cota normal da API).
 */
const geocodeCache = new Map<string, LatLng>();

let loaderPromise: Promise<void> | null = null;

/** Carrega o script da Maps JavaScript API uma única vez (mesmo que o componente monte mais de uma vez). */
function carregarGoogleMaps(apiKey: string): Promise<void> {
  if (typeof window !== "undefined" && window.google?.maps) {
    return Promise.resolve();
  }
  if (loaderPromise) return loaderPromise;

  loaderPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&libraries=geocoding`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Falha ao carregar o script do Google Maps."));
    document.head.appendChild(script);
  });
  return loaderPromise;
}

function geocodificarEndereco(
  geocoder: google.maps.Geocoder,
  endereco: string,
): Promise<LatLng | null> {
  const cacheado = geocodeCache.get(endereco);
  if (cacheado) return Promise.resolve(cacheado);

  return new Promise((resolve) => {
    geocoder.geocode({ address: endereco }, (results, status) => {
      if (status === "OK" && results && results[0]) {
        const loc = results[0].geometry.location;
        const ponto = { lat: loc.lat(), lng: loc.lng() };
        geocodeCache.set(endereco, ponto);
        resolve(ponto);
      } else {
        console.warn(
          `[RoteiroMapa] Não foi possível geocodificar o endereço "${endereco}" (status: ${status}).`,
        );
        resolve(null);
      }
    });
  });
}

interface ItemComPonto {
  item: ItemItinerario;
  ponto: LatLng;
  ordem: number;
}

export interface RoteiroMapaProps {
  itens: ItemItinerario[];
}

/**
 * Mapa do roteiro, com seletor de dia (+ "Viagem toda") e marcadores
 * numerados conectados por polylines retas, uma cor por dia.
 */
export function RoteiroMapa({ itens }: RoteiroMapaProps) {
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  const [status, setStatus] = useState<
    "sem-chave" | "carregando" | "pronto" | "erro"
  >(GOOGLE_MAPS_BROWSER_KEY ? "carregando" : "sem-chave");

  const diasOrdenados = useMemo(() => {
    const vistos = new Set<number>();
    const ordem: number[] = [];
    for (const item of itens) {
      if (!vistos.has(item.dia)) {
        vistos.add(item.dia);
        ordem.push(item.dia);
      }
    }
    return ordem.sort((a, b) => a - b);
  }, [itens]);

  const [diaSelecionado, setDiaSelecionado] = useState<number | "todos">(
    diasOrdenados[0] ?? "todos",
  );

  // Se o itinerário muda (ex.: troca de plano) e o dia selecionado some, volta pro primeiro.
  useEffect(() => {
    if (diaSelecionado !== "todos" && !diasOrdenados.includes(diaSelecionado)) {
      setDiaSelecionado(diasOrdenados[0] ?? "todos");
    }
  }, [diasOrdenados, diaSelecionado]);

  // Carrega o script do Google Maps (uma vez) e cria o mapa.
  useEffect(() => {
    if (!GOOGLE_MAPS_BROWSER_KEY) return;
    if (!mapDivRef.current) return;

    let cancelado = false;
    carregarGoogleMaps(GOOGLE_MAPS_BROWSER_KEY)
      .then(() => {
        if (cancelado || !mapDivRef.current) return;
        if (!mapRef.current) {
          mapRef.current = new google.maps.Map(mapDivRef.current, {
            center: { lat: -15.78, lng: -47.93 }, // centro do Brasil — ponto de partida neutro antes do fitBounds
            zoom: 4,
          });
          infoWindowRef.current = new google.maps.InfoWindow();
        }
        setStatus("pronto");
      })
      .catch((err) => {
        console.warn("[RoteiroMapa] Erro ao carregar o Google Maps:", err);
        if (!cancelado) setStatus("erro");
      });

    return () => {
      cancelado = true;
    };
  }, []);

  // Geocodifica, desenha marcadores/polylines e ajusta o enquadramento sempre que o dia selecionado (ou o itinerário) muda.
  useEffect(() => {
    if (status !== "pronto" || !mapRef.current) return;

    const itensVisiveis =
      diaSelecionado === "todos"
        ? itens
        : itens.filter((item) => item.dia === diaSelecionado);

    let cancelado = false;

    async function desenhar() {
      const geocoder = new google.maps.Geocoder();
      const map = mapRef.current;
      if (!map) return;

      // Limpa marcadores/linhas da renderização anterior.
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];

      // Agrupa por dia, preservando a ordem do itinerário dentro de cada dia (ordem de visita).
      const porDia = new Map<number, ItemItinerario[]>();
      for (const item of itensVisiveis) {
        if (!item.endereco) continue;
        const lista = porDia.get(item.dia) ?? [];
        lista.push(item);
        porDia.set(item.dia, lista);
      }

      const bounds = new google.maps.LatLngBounds();
      let algumPonto = false;

      for (const [dia, itensDoDia] of porDia) {
        const cor = corDoDia(dia, diasOrdenados);
        const comPontos: ItemComPonto[] = [];

        for (const [indice, item] of itensDoDia.entries()) {
          if (!item.endereco) continue;
          const ponto = await geocodificarEndereco(geocoder, item.endereco);
          if (cancelado) return;
          if (!ponto) continue; // falha isolada nesse item — não derruba o mapa inteiro
          comPontos.push({ item, ponto, ordem: indice + 1 });
        }

        if (comPontos.length === 0) continue;

        for (const { item, ponto, ordem } of comPontos) {
          const marker = new google.maps.Marker({
            map,
            position: ponto,
            label: {
              text: String(ordem),
              color: "#ffffff",
              fontSize: "11px",
              fontWeight: "bold",
            },
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 12,
              fillColor: cor,
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
            },
            title: item.local,
          });
          marker.addListener("click", () => {
            const info = infoWindowRef.current;
            if (!info) return;
            info.setContent(
              `<div style="max-width:220px;font-family:system-ui,sans-serif">
                <strong>${escapeHtml(item.local)}</strong><br/>
                <span style="color:#666;font-size:12px">${escapeHtml(item.horario)}${item.duracao ? ` · ${escapeHtml(item.duracao)}` : ""}</span>
                <p style="margin:6px 0 0;font-size:13px">${escapeHtml(item.descricao)}</p>
              </div>`,
            );
            info.open(map, marker);
          });
          markersRef.current.push(marker);
          bounds.extend(ponto);
          algumPonto = true;
        }

        if (comPontos.length > 1) {
          const polyline = new google.maps.Polyline({
            map,
            path: comPontos.map((c) => c.ponto),
            strokeColor: cor,
            strokeOpacity: 0.8,
            strokeWeight: 3,
          });
          polylinesRef.current.push(polyline);
        }
      }

      if (algumPonto && !cancelado) {
        map.fitBounds(bounds, 48);
      }
    }

    void desenhar();

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, diaSelecionado, itens]);

  if (status === "sem-chave") {
    return (
      <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-secondary/40 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Mapa indisponível</p>
        <p className="text-xs text-muted-foreground">
          configure VITE_GOOGLE_MAPS_BROWSER_KEY
        </p>
      </div>
    );
  }

  if (status === "erro") {
    return (
      <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-secondary/40 p-6 text-center">
        <p className="text-sm font-medium text-foreground">
          Não foi possível carregar o mapa
        </p>
        <p className="text-xs text-muted-foreground">
          Verifique a conexão ou a chave VITE_GOOGLE_MAPS_BROWSER_KEY.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {diasOrdenados.map((dia) => (
          <button
            key={dia}
            type="button"
            onClick={() => setDiaSelecionado(dia)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              diaSelecionado === dia
                ? "bg-primary text-primary-foreground"
                : "border-2 border-primary bg-transparent text-primary hover:bg-primary/10"
            }`}
          >
            Dia {dia}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setDiaSelecionado("todos")}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
            diaSelecionado === "todos"
              ? "bg-primary text-primary-foreground"
              : "border-2 border-primary bg-transparent text-primary hover:bg-primary/10"
          }`}
        >
          Viagem toda
        </button>
      </div>

      <div
        ref={mapDivRef}
        className="h-[420px] w-full overflow-hidden rounded-2xl border border-border"
      />

      {status === "carregando" && (
        <p className="text-center text-xs text-muted-foreground">
          Carregando mapa...
        </p>
      )}
    </div>
  );
}

function escapeHtml(texto: string): string {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}
