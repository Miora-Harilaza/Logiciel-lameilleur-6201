import { Link, Redirect, useLocation } from "wouter";
import { motion } from "framer-motion";
import { GraduationCap, UserRound, ArrowLeft } from "lucide-react";
import { homePathFor, useAuth } from "@/lib/auth";
import { DEMO_ACCOUNTS } from "@/lib/data";
import { ROLE_LABELS } from "@/lib/permissions";
import { initials } from "@/lib/format";
import { useToast } from "@/components/ui/toast";

export default function LoginPage() {
  const { account, role, login } = useAuth();
  const [, navigate] = useLocation();
  const toast = useToast();

  if (account && role) return <Redirect to={homePathFor(role)} />;

  function choose(id: string) {
    const picked = login(id);
    if (!picked) {
      toast.error("Compte introuvable.");
      return;
    }
    toast.success(`Bienvenue, ${picked.name.split(" ")[0]} !`);
    navigate(homePathFor(picked.role));
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-brand-900">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(250,204,21,0.18),transparent_40%),radial-gradient(circle_at_80%_80%,rgba(56,189,248,0.22),transparent_45%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-12 sm:px-6">
        <Link href="/" className="mb-8 inline-flex w-fit items-center gap-2 text-sm font-semibold text-brand-200 hover:text-white">
          <ArrowLeft className="size-4" /> Retour au site public
        </Link>
        <div className="mb-10 flex items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-sun-400 text-brand-900">
            <GraduationCap className="size-6" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Espace privé LE MEILLEUR</h1>
            <p className="text-sm text-brand-200">Choisissez un profil de démonstration pour explorer l'application.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((a, i) => (
            <motion.button
              key={a.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => choose(a.id)}
              className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 text-left backdrop-blur transition hover:-translate-y-0.5 hover:border-sun-400/60 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sun-400 text-sm font-extrabold text-brand-900">
                {a.role === "parent" ? <UserRound className="size-5" /> : initials(a.name.split(" ")[0] ?? "", a.name.split(" ").slice(-1)[0] ?? "")}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold uppercase tracking-wider text-sun-300">{ROLE_LABELS[a.role]}</span>
                <span className="block truncate font-bold text-white">{a.name}</span>
                <span className="block truncate text-xs text-brand-200">{a.title}</span>
              </span>
            </motion.button>
          ))}
        </div>
        <p className="mt-8 text-xs text-brand-300">Démonstration : aucun mot de passe requis. Les données sont enregistrées dans ce navigateur.</p>
      </div>
    </div>
  );
}
