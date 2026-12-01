import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/ui/toast";
import { hydrate } from "@/lib/data";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
});

interface ProviderProps {
  children: React.ReactNode;
}

// Attend le chargement des données depuis Turso avant d'afficher l'application.
function DataGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setPhase("loading");
    hydrate()
      .then(() => alive && setPhase("ready"))
      .catch(() => alive && setPhase("error"));
    return () => {
      alive = false;
    };
  }, [attempt]);

  if (phase === "ready") return <>{children}</>;
  if (phase === "loading") {
    return <div className="flex min-h-screen items-center justify-center text-sm text-mist-500">Chargement des données…</div>;
  }
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-semibold text-brand-900">Impossible de joindre la base de données.</p>
      <button type="button" className="btn-primary" onClick={() => setAttempt((n) => n + 1)}>
        Réessayer
      </button>
    </div>
  );
}

// Providers globaux : requêtes (TanStack Query), données (DataGate), session de démonstration, notifications.
// La session est après DataGate : les comptes issus d'une demande sont résolus sur des données déjà chargées.
export function Provider({ children }: ProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <DataGate>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </DataGate>
    </QueryClientProvider>
  );
}
