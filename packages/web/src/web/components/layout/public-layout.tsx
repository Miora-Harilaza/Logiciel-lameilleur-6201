import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { Download, GraduationCap, Mail, MapPin, Menu, Phone, X } from "lucide-react";
import { SCHOOL_INFO } from "@/lib/levels";

const NAV = [
  { href: "/a-propos", label: "À propos" },
  { href: "/classes", label: "Nos classes" },
  { href: "/evenements", label: "Événements" },
  { href: "/galerie", label: "Galerie" },
  { href: "/actualites", label: "Actualités" },
  { href: "/admissions", label: "Admissions" },
  { href: "/contact", label: "Contact" },
];

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function PublicLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    setIsInstalled(window.matchMedia("(display-mode: standalone)").matches);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowInstallHelp((visible) => !visible);
      return;
    }

    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setIsInstalled(true);
    setInstallPrompt(null);
  };

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [location]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-30 border-b border-mist-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <GraduationCap className="size-5" />
            </span>
            <span className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-brand-900">LE MEILLEUR</span>
              <span className="block text-[11px] font-medium text-mist-500">Jardin d'enfants · CM2</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 xl:flex" aria-label="Navigation du site">
            {NAV.map((item) => {
              const active = location === item.href;
              return (
                <Link key={item.href} href={item.href} className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${active ? "bg-brand-50 text-brand-700" : "text-mist-700 hover:bg-mist-100 hover:text-brand-700"}`}>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/connexion" className="btn-secondary hidden sm:inline-flex">
              Espace connecté
            </Link>
            <Link href="/admissions" className="btn-accent hidden md:inline-flex">
              Inscrire mon enfant
            </Link>
            <button type="button" onClick={() => setOpen(true)} className="rounded-lg p-2 text-brand-900 hover:bg-mist-100 xl:hidden" aria-label="Ouvrir le menu">
              <Menu className="size-6" />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-50 xl:hidden">
              <motion.div className="absolute inset-0 bg-brand-900/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
              <motion.div
                className="absolute inset-y-0 right-0 flex w-80 max-w-[88vw] flex-col bg-white p-6 shadow-lift"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "tween", duration: 0.22 }}
              >
                <div className="mb-6 flex items-center justify-between">
                  <span className="font-extrabold text-brand-900">Menu</span>
                  <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-mist-500 hover:bg-mist-100" aria-label="Fermer le menu">
                    <X className="size-5" />
                  </button>
                </div>
                <nav className="flex flex-col gap-1">
                  <Link href="/" className="rounded-xl px-4 py-3 font-semibold text-mist-700 hover:bg-mist-100">
                    Accueil
                  </Link>
                  {NAV.map((item) => (
                    <Link key={item.href} href={item.href} className="rounded-xl px-4 py-3 font-semibold text-mist-700 hover:bg-mist-100">
                      {item.label}
                    </Link>
                  ))}
                </nav>
                <div className="mt-auto flex flex-col gap-3">
                  <Link href="/admissions" className="btn-accent">
                    Inscrire mon enfant
                  </Link>
                  <Link href="/connexion" className="btn-secondary">
                    Espace connecté
                  </Link>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-brand-900 text-brand-100">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-sun-400 text-brand-900">
                <GraduationCap className="size-5" />
              </span>
              <span className="text-lg font-extrabold text-white">LE MEILLEUR</span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-200">
              Un établissement bienveillant du jardin d'enfants au CM2, où chaque enfant grandit à son rythme.
            </p>
          </div>
          <div className="space-y-3 text-sm">
            <p className="font-bold text-white">Nous trouver</p>
            <p className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-sun-300" />{SCHOOL_INFO.address}</p>
            <p className="flex gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-sun-300" />{SCHOOL_INFO.phone}</p>
            <p className="flex gap-2"><Mail className="mt-0.5 size-4 shrink-0 text-sun-300" />{SCHOOL_INFO.email}</p>
          </div>
          <div className="space-y-3 text-sm">
            <p className="font-bold text-white">Horaires</p>
            <p className="leading-relaxed text-brand-200">{SCHOOL_INFO.hours}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2">
              <Link href="/admissions" className="hover:text-sun-300">Admissions</Link>
              <Link href="/actualites" className="hover:text-sun-300">Actualités</Link>
              <Link href="/galerie" className="hover:text-sun-300">Galerie</Link>
              <Link href="/connexion" className="hover:text-sun-300">Espace connecté</Link>
            </div>
            {!isInstalled && (
              <div className="pt-3">
                <button type="button" onClick={handleInstall} className="inline-flex items-center gap-2 rounded-lg bg-sun-400 px-4 py-2.5 font-bold text-brand-900 transition hover:bg-sun-300">
                  <Download className="size-4" /> Télécharger l'application
                </button>
                {showInstallHelp && (
                  <p className="mt-3 max-w-sm text-xs leading-relaxed text-brand-200">
                    Sur Android, ouvrez le menu du navigateur puis choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil ». Sur iPhone, dans Safari, touchez Partager puis « Sur l'écran d'accueil ».
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-brand-300">
          © {new Date().getFullYear()} LE MEILLEUR · Tous droits réservés
        </div>
      </footer>
    </div>
  );
}
