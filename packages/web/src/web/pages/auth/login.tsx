import { useState, type FormEvent } from "react";
import { Link, Redirect, useLocation } from "wouter";
import { motion } from "framer-motion";
import { GraduationCap, UserRound, ArrowLeft, Lock, Mail, Eye, EyeOff } from "lucide-react";
import { homePathFor, useAuth } from "@/lib/auth";
import { DEMO_ACCOUNTS, repo } from "@/lib/data";
import { ROLE_LABELS } from "@/lib/permissions";
import { initials } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { Modal } from "@/components/ui/modal";

export default function LoginPage() {
  const { account, role, login } = useAuth();
  const [, navigate] = useLocation();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountError, setAccountError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  if (account && role) return <Redirect to={homePathFor(role)} />;

  async function submitAccount(e: FormEvent) {
    e.preventDefault();
    setChecking(true);
    setAccountError(null);
    try {
      const result = await repo.authenticateAccount(email, accountPassword);
      if (!result.ok) {
        setAccountError(
          result.reason === "non_activé"
            ? "Votre compte n'est pas encore activé par l'administration."
            : "Adresse e-mail ou mot de passe incorrect.",
        );
        return;
      }
      const picked = login(result.accountId);
      if (!picked) {
        toast.error("Compte introuvable.");
        return;
      }
      toast.success(`Bienvenue, ${picked.name.split(" ")[0]} !`);
      navigate(homePathFor(picked.role));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setChecking(false);
    }
  }

  const selected = DEMO_ACCOUNTS.find((a) => a.id === selectedId) ?? null;

  function pick(id: string) {
    setSelectedId(id);
    setPassword("");
    setShowPassword(false);
    setError(null);
  }

  function closePasswordModal() {
    setSelectedId(null);
    setPassword("");
    setShowPassword(false);
    setError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setChecking(true);
    try {
      if (!(await repo.checkAccountPassword(selected.id, password))) {
        setError("Mot de passe incorrect.");
        return;
      }
      const picked = login(selected.id);
      if (!picked) {
        toast.error("Compte introuvable.");
        return;
      }
      toast.success(`Bienvenue, ${picked.name.split(" ")[0]} !`);
      navigate(homePathFor(picked.role));
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-brand-900">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(250,204,21,0.18),transparent_40%),radial-gradient(circle_at_80%_80%,rgba(56,189,248,0.22),transparent_45%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-12 sm:px-6">
        <Link href="/a-propos" className="mb-8 inline-flex w-fit items-center gap-2 text-sm font-semibold text-brand-200 hover:text-white">
          <ArrowLeft className="size-4" /> Retour au site public
        </Link>
        <div className="mb-10 flex items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-sun-400 text-brand-900">
            <GraduationCap className="size-6" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Espace privé LE MEILLEUR</h1>
            <p className="text-sm text-brand-200">Choisissez votre profil, puis saisissez son mot de passe.</p>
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
              onClick={() => pick(a.id)}
              aria-pressed={selectedId === a.id}
              className={`group flex items-center gap-4 rounded-2xl border p-5 text-left backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400 ${selectedId === a.id ? "border-sun-400 bg-white/10" : "border-white/10 bg-white/5 hover:border-sun-400/60"}`}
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

        <Modal
          open={Boolean(selected)}
          onClose={closePasswordModal}
          title="Connexion à votre espace"
          description={selected ? `${ROLE_LABELS[selected.role]} · ${selected.name}` : undefined}
          size="sm"
        >
          {selected && (
            <form key={selected.id} onSubmit={submit} className="flex flex-col gap-4">
              <label className="text-sm font-semibold text-brand-900">
                <span className="mb-1 flex items-center gap-2"><Lock className="size-4 text-sun-500" /> Mot de passe</span>
                <span className="relative block">
                  <input
                    type={showPassword ? "text" : "password"}
                    aria-label={`Mot de passe de ${selected.name}`}
                    autoComplete="current-password"
                    autoFocus
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    className="w-full rounded-xl border border-mist-300 bg-white px-4 py-2.5 pr-12 text-ink placeholder:text-mist-400 focus:border-sun-400 focus:outline-none focus:ring-2 focus:ring-sun-400/40"
                    placeholder="Mot de passe"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-mist-500 hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400"
                  >
                    {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </span>
              </label>
              {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
              <button type="submit" disabled={checking} className="rounded-xl bg-sun-400 px-5 py-2.5 font-bold text-brand-900 hover:bg-sun-300 disabled:opacity-60">
                {checking ? "Vérification…" : "Se connecter"}
              </button>
            </form>
          )}
        </Modal>

        <section className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
          <h2 className="text-base font-bold text-white">Connexion avec mon compte</h2>
          <p className="mb-4 text-sm text-brand-200">
            Pour un compte créé depuis le site. Il doit avoir été activé par l'administration.
          </p>
          <form onSubmit={submitAccount} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end" aria-label="Connexion avec mon compte">
            <label htmlFor="account-email" className="flex-1 text-sm font-semibold text-white">
              <span className="mb-1 flex items-center gap-2"><Mail className="size-4 text-sun-300" /> Adresse e-mail</span>
              <input
                id="account-email"
                aria-label="Adresse e-mail"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setAccountError(null);
                }}
                className="w-full rounded-xl border border-white/20 bg-brand-950/40 px-4 py-2.5 text-white placeholder:text-brand-300 focus:border-sun-400 focus:outline-none focus:ring-2 focus:ring-sun-400/40"
                placeholder="prenom.nom@exemple.com"
              />
            </label>
            <label htmlFor="account-password" className="flex-1 text-sm font-semibold text-white">
              <span className="mb-1 flex items-center gap-2"><Lock className="size-4 text-sun-300" /> Mot de passe</span>
              <input
                id="account-password"
                aria-label="Mot de passe"
                type="password"
                autoComplete="current-password"
                value={accountPassword}
                onChange={(e) => {
                  setAccountPassword(e.target.value);
                  setAccountError(null);
                }}
                className="w-full rounded-xl border border-white/20 bg-brand-950/40 px-4 py-2.5 text-white placeholder:text-brand-300 focus:border-sun-400 focus:outline-none focus:ring-2 focus:ring-sun-400/40"
              />
            </label>
            <button type="submit" disabled={checking} className="rounded-xl bg-sun-400 px-5 py-2.5 font-bold text-brand-900 hover:bg-sun-300 disabled:opacity-60">
              {checking ? "Vérification…" : "Se connecter"}
            </button>
            {accountError && <p role="alert" className="text-sm font-semibold text-red-300 sm:basis-full">{accountError}</p>}
          </form>
          <p className="mt-4 text-sm text-brand-200">
            Pas encore de compte ?{" "}
            <Link href="/creer-un-compte" className="font-bold text-sun-300 hover:text-white hover:underline">
              Créer un compte
            </Link>
          </p>
        </section>

        <p className="mt-8 text-xs text-brand-300">Accès par mot de passe statique (démonstration). Les données sont enregistrées dans ce navigateur.</p>
      </div>
    </div>
  );
}
