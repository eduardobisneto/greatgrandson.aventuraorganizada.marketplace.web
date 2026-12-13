import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { MapaPrestadores } from "@/components/MapaPrestadores";
import {
  fetchPrestadoresMapa,
  filtrarItensEncontrados,
  formatarPreco,
  listarRegioes,
  listarTiposServico,
  type ItemEncontrado,
} from "@/lib/prestadores-atracoes";

export const Route = createFileRoute("/encontrar")({
  loader: async () => {
    try {
      return await fetchPrestadoresMapa();
    } catch {
      return [];
    }
  },
  component: EncontrarPage,
});

function EncontrarPage() {
  const itens = Route.useLoaderData();
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [regiao, setRegiao] = useState("");
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);

  const regioes = useMemo(() => listarRegioes(itens), [itens]);
  const tipos = useMemo(() => listarTiposServico(itens), [itens]);

  const itensFiltrados = useMemo(
    () =>
      filtrarItensEncontrados(itens, {
        busca: busca || undefined,
        tipo: tipo || undefined,
        regiao: regiao || undefined,
      }),
    [itens, busca, tipo, regiao],
  );

  return (
    <section
      className="min-h-screen pt-16"
      style={{
        backgroundColor: "var(--color-aventura-paper)",
        fontFamily: "var(--font-body)",
      }}
    >
      <div className="container-tight py-8">
        <span
          className="text-sm font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-aventura-terracota)" }}
        >
          Encontrar
        </span>
        <h1
          className="mt-2 text-balance text-3xl uppercase md:text-4xl"
          style={{
            fontFamily: "var(--font-aventura-display)",
            color: "var(--color-aventura-teal)",
          }}
        >
          Prestadores aprovados perto de você
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Hospedagem, guias, travessias, eventos e atrações gratuitas — tudo num
          só mapa, cadastrado pelos próprios prestadores.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome ou serviço..."
              className="w-full rounded-full border border-border bg-background py-2.5 pl-9 pr-4 text-sm outline-none focus:border-primary"
              aria-label="Buscar"
            />
          </div>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="rounded-full border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary"
            aria-label="Filtrar por tipo de serviço"
          >
            <option value="">Todos os tipos de serviço</option>
            {tipos.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={regiao}
            onChange={(e) => setRegiao(e.target.value)}
            className="rounded-full border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary"
            aria-label="Filtrar por região"
          >
            <option value="">Todas as regiões</option>
            {regioes.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="order-2 max-h-[70vh] space-y-3 overflow-y-auto lg:order-1">
            {itensFiltrados.length === 0 && (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Nenhum prestador encontrado com esses filtros.
              </p>
            )}
            {itensFiltrados.map((item) => (
              <CardPrestador
                key={item.id}
                item={item}
                selecionado={item.id === selecionadoId}
                onSelecionar={() => setSelecionadoId(item.id)}
              />
            ))}
          </div>
          <div className="order-1 h-[70vh] lg:order-2">
            <MapaPrestadores
              itens={itensFiltrados}
              selecionadoId={selecionadoId}
              onSelecionar={setSelecionadoId}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function CardPrestador({
  item,
  selecionado,
  onSelecionar,
}: {
  item: ItemEncontrado;
  selecionado: boolean;
  onSelecionar: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelecionar}
      className="block w-full rounded-2xl border p-4 text-left transition-colors"
      style={{
        borderColor: selecionado
          ? "var(--color-aventura-terracota)"
          : "var(--color-border)",
        backgroundColor: "var(--color-aventura-paper-dark)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--color-aventura-terracota)" }}
          >
            {item.tipoServicoLivre}
          </p>
          <h3 className="mt-1 font-semibold text-foreground">{item.titulo}</h3>
          <p className="text-xs text-muted-foreground">{item.prestadorNome}</p>
        </div>
        <span
          className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
          style={{
            backgroundColor: item.gratuito
              ? "var(--color-aventura-teal)"
              : "var(--color-aventura-amber)",
            color: item.gratuito ? "#fff" : "#1a1206",
          }}
        >
          {formatarPreco(item)}
        </span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {item.descricaoResumo}
      </p>
      <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground">
        <MapPin className="h-3 w-3" />
        {item.regiao}
      </p>
    </button>
  );
}
