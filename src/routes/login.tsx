import {
  createFileRoute,
  Link,
  useNavigate,
  useSearch,
} from "@tanstack/react-router";
import { Check, Eye, EyeOff, Mountain } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect:
      typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  component: LoginPage,
});

const beneficios = [
  "Roteiros personalizados para o seu estilo de viagem",
  "Guias locais verificados em cada destino",
  "Experiências curadas, sem surpresas de última hora",
];

function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const { redirect } = useSearch({ from: "/login" });

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      await signIn({ email, senha });
      navigate({ to: redirect ?? "/planejar-viagem" });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full">
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-forest-900 px-12 py-10 text-sand-50 lg:flex">
        <div className="flex items-center gap-2">
          <Mountain className="h-7 w-7 text-forest-300" />
          <span className="font-display text-xl leading-none tracking-tight">
            Aventura Organizada
          </span>
        </div>

        <div className="max-w-md">
          <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-forest-200">
            Roteiros sob medida · Guias locais
          </span>
          <h1 className="mt-6 text-balance font-display text-4xl leading-tight md:text-5xl">
            Sua próxima aventura começa aqui.
          </h1>
          <p className="mt-4 text-pretty text-forest-100/90">
            Entre na sua conta para planejar viagens, acompanhar reservas e
            descobrir experiências selecionadas com cuidado para cada destino.
          </p>

          <ul className="mt-8 space-y-3">
            {beneficios.map((beneficio) => (
              <li key={beneficio} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-300/20">
                  <Check className="h-3.5 w-3.5 text-forest-300" />
                </span>
                <span className="text-sm text-forest-50/90">{beneficio}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-forest-200/60">
          © {new Date().getFullYear()} Aventura Organizada
        </p>
      </aside>

      <main className="flex w-full flex-1 items-center justify-center bg-background px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <Mountain className="h-6 w-6 text-primary" />
            <span className="font-display text-lg leading-none tracking-tight text-foreground">
              Aventura Organizada
            </span>
          </div>

          <h2 className="text-balance font-display text-3xl text-foreground">
            Que bom te ver de novo
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Entre com seu e-mail e senha para continuar planejando.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="text-sm font-medium text-foreground"
              >
                E-mail
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary"
                placeholder="voce@email.com"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="senha"
                  className="text-sm font-medium text-foreground"
                >
                  Senha
                </label>
                <span
                  className="text-xs font-medium text-muted-foreground"
                  title="Em breve"
                >
                  Esqueci a senha
                </span>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="senha"
                  type={mostrarSenha ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 pr-11 text-sm outline-none transition-colors focus:border-primary"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                >
                  {mostrarSenha ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {erro && <p className="text-sm text-destructive">{erro}</p>}

            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {carregando ? "Entrando..." : "Entrar"}
            </button>

            <p className="text-center text-sm text-muted-foreground">
              Ainda não tem conta?{" "}
              <Link
                to="/cadastro"
                search={{ redirect }}
                className="font-medium text-primary hover:text-primary/80"
              >
                Criar conta grátis
              </Link>
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
