import { createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { useMemo, useState } from "react";

import {
  fetchAtracoes,
  filtrarItensEncontrados,
  formatarPreco,
  listarRegioes,
  listarTiposServico,
  type ItemEncontrado,
} from "@/lib/prestadores-atracoes";

export const Route = createFileRoute("/atracoes")({
  loader: async () => {
    try {
      return await fetchAtracoes();
    } catch {
      return [];
    }
  },
  component: AtracoesPage,
});

type FiltroGratuidade = "todas" | "gratuitas" | "pagas";

function AtracoesPage() {
  const itens = Route.useLoaderData();
  const [regiao, setRegiao] = useState("");
  const [tipo, setTipo] = useState("");
  const [gratuidade, setGratuidade] = useState<FiltroGratuidade>("todas");

  const regioes = useMemo(() => listarRegioes(itens), [itens]);
  const tipos = useMemo(() => listarTiposServico(itens), [itens]);

  const itensFiltrados = useMemo(
    () =>
      filtrarItensEncontrados(itens, {
        regiao: regiao || undefined,
        tipo: tipo || undefined,
        somenteGratuito:
          gratuidade === "todas" ? undefined : gratuidade === "gratuitas",
      }),
    [itens, regiao, tipo, gratuidade],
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
          Atrações
        </span>
        <h1
          className="mt-2 text-balance text-3xl uppercase md:text-4xl"
          style={{
            fontFamily: "var(--font-aventura-display)",
            color: "var(--color-aventura-teal)",
          }}
        >
          Pontos turísticos gratuitos e pagos
        </h1>

        <div className="mt-6 flex flex-wrap gap-3">
          {(
            [
              { v: "todas", label: "Todas" },
              { v: "gratuitas", label: "Gratuitas" },
              { v: "pagas", label: "Pagas" },
            ] as const
          ).map((opcao) => (
            <button
              key={opcao.v}
              type="button"
              onClick={() => setGratuidade(opcao.v)}
              className="rounded-full border px-4 py-2 text-sm font-semibold transition-colors"
              style={
                gratuidade === opcao.v
                  ? {
                      backgroundColor: "var(--color-aventura-terracota)",
                      borderColor: "var(--color-aventura-terracota)",
                      color: "#fff",
                    }
                  : { borderColor: "var(--color-border)" }
              }
            >
              {opcao.label}
            </button>
          ))}

          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="rounded-full border border-border bg-background px-4 py-2 text-sm outline-none focus:border-primary"
            aria-label="Filtrar por tipo"
          >
            <option value="">Todos os tipos</option>
            {tipos.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={regiao}
            onChange={(e) => setRegiao(e.target.value)}
            className="rounded-full border border-border bg-background px-4 py-2 text-sm outline-none focus:border-primary"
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

        {itensFiltrados.length === 0 && (
          <p className="mt-10 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Nenhuma atração encontrada com esses filtros.
          </p>
        )}

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {itensFiltrados.map((item) => (
            <CardAtracao key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CardAtracao({ item }: { item: ItemEncontrado }) {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl border"
      style={{
        borderColor: "var(--color-border)",
        backgroundColor: "var(--color-aventura-paper-dark)",
      }}
    >
      <div className="flex items-start justify-between gap-3 p-5">
        <div>
          <p
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--color-aventura-terracota)" }}
          >
            {item.tipoServicoLivre}
          </p>
          <h3
            className="mt-1 text-lg"
            style={{ fontFamily: "var(--font-aventura-display)" }}
          >
            {item.titulo}
          </h3>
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
      <div className="flex-1 px-5 pb-5">
        <p className="text-sm text-muted-foreground">{item.descricaoResumo}</p>
        <p className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3" />
          {item.regiao}
        </p>
      </div>
    </div>
  );
}
