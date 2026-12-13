/**
 * Mapa Google Maps com um pin por item (prestador aprovado ou atração),
 * usado em `/encontrar`. Pensado pra ser reaproveitado depois pelo mapa do
 * roteiro dia a dia (mesmo padrão de carregamento via
 * `src/lib/google-maps-loader.ts`).
 *
 * `tipoServicoLivre` é texto livre (sem enum fixo — ver
 * `src/lib/prestadores-atracoes.ts`), então a cor do pin é derivada por
 * hash do texto em vez de um switch fechado: qualquer categoria nova que
 * um prestador cadastrar automaticamente ganha uma cor estável, sem
 * precisar de deploy.
 */
import { useEffect, useRef, useState } from "react";

import type { ItemEncontrado } from "@/lib/prestadores-atracoes";
import { carregarGoogleMaps } from "@/lib/google-maps-loader";

const PALETA_PINS = [
  "#E2552B", // terracota
  "#0E4A49", // teal profundo
  "#F2A33C", // âmbar
  "#8B5E3C",
  "#4A7C59",
  "#6B5CA5",
];

export function corDoPin(tipoServicoLivre: string): string {
  let hash = 0;
  for (const char of tipoServicoLivre) {
    hash = (hash * 31 + char.charCodeAt(0)) % 997;
  }
  return PALETA_PINS[hash % PALETA_PINS.length]!;
}

export function MapaPrestadores({
  itens,
  selecionadoId,
  onSelecionar,
}: {
  itens: ItemEncontrado[];
  selecionadoId?: string | null;
  onSelecionar?: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const marcadoresRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const [erro, setErro] = useState<string | null>(null);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    let cancelado = false;
    carregarGoogleMaps()
      .then(() => {
        if (cancelado || !containerRef.current) return;
        mapRef.current = new window.google!.maps.Map(containerRef.current, {
          center: { lat: -21.1, lng: -56.5 },
          zoom: 6,
          mapId: undefined,
        });
        setCarregado(true);
      })
      .catch((err: Error) => {
        if (!cancelado) setErro(err.message);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    if (!carregado || !mapRef.current) return;
    const google = window.google!;
    const map = mapRef.current;

    for (const marker of marcadoresRef.current.values()) marker.setMap(null);
    marcadoresRef.current.clear();

    const bounds = new google.maps.LatLngBounds();
    for (const item of itens) {
      const marker = new google.maps.Marker({
        map,
        position: { lat: item.latitude, lng: item.longitude },
        title: item.titulo,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor: corDoPin(item.tipoServicoLivre),
          fillOpacity: 1,
          strokeColor: "#FCF8EF",
          strokeWeight: 2,
          scale: item.id === selecionadoId ? 11 : 8,
        },
      });
      marker.addListener("click", () => onSelecionar?.(item.id));
      marcadoresRef.current.set(item.id, marker);
      bounds.extend({ lat: item.latitude, lng: item.longitude });
    }

    if (itens.length > 0) map.fitBounds(bounds);
  }, [carregado, itens, selecionadoId, onSelecionar]);

  if (erro) {
    return (
      <div className="flex h-full min-h-[320px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-secondary/40 p-6 text-center">
        <p className="text-sm font-medium text-muted-foreground">
          Não foi possível carregar o mapa.
        </p>
        <p className="text-xs text-muted-foreground">
          Confira a lista abaixo — os mesmos resultados aparecem lá.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="mapa-prestadores"
      className="h-full min-h-[320px] w-full rounded-2xl"
    />
  );
}
