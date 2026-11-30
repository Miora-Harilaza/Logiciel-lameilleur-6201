import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { GraduationCap, LogOut, Menu, X, ExternalLink } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/permissions";
import { initials } from "@/lib/format";
import { useToast } from "@/components/ui/toast";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Le lien reste actif sur les sous-pages (ex. /admin/eleves/e1). */
  matchChildren?: boolean;
}

function isActive(location: string, item: NavItem) {
  if (location === item.href) return true;
  return item.matchChildren !== false && location.startsWith(`${item.href}/`);
}

function Brand({ subtitle }: { subtitle: string }) {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-sun-400 text-brand-900 shadow-sm">
        <GraduationCap className="size-5" />
      </span>
      <span>
        <span className="block text-base font-extrabold tracking-tight text-white">LE MEILLEUR</span>
        <span className="block text-[11px] font-medium text-brand-200">{subtitle}</span>
      </span>
    </Link>
  );
}

function SidebarContent({ nav, subtitle, onNavigate }: { nav: NavItem[]; subtitle: string; onNavigate?: () => void }) {
  const [location] = useLocation();
  const { account, role, logout } = useAuth();
  const toast = useToast();

  function handleLogout() {
    logout();
    toast.info("Vous êtes déconnecté.");
    window.location.assign("/connexion");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-6">
        <Brand subtitle={subtitle} />
      </div>
      <nav className="flex-1 space-y-1 px-3" aria-label="Navigation principale">
        {nav.map((item) => {
          const active = isActive(location, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                active ? "bg-white/12 text-white shadow-sm ring-1 ring-white/10" : "text-brand-200 hover:bg-white/8 hover:text-white"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <Icon className={`size-[18px] ${active ? "text-sun-300" : "text-brand-300 group-hover:text-sun-300"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-3 border-t border-white/10 p-4">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-brand-200 hover:bg-white/8 hover:text-white">
          <ExternalLink className="size-3.5" /> Voir le site public
        </Link>
        <div className="flex items-center gap-3 rounded-xl bg-white/8 p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sun-400 text-xs font-extrabold text-brand-900">
            {account ? initials(account.name.split(" ")[0] ?? "", account.name.split(" ").slice(-1)[0] ?? "") : ""}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{account?.name}</p>
            <p className="truncate text-xs text-brand-200">{role ? ROLE_LABELS[role] : ""}</p>
          </div>
          <button type="button" onClick={handleLogout} className="rounded-lg p-2 text-brand-200 hover:bg-white/10 hover:text-white" aria-label="Se déconnecter" title="Se déconnecter">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Coquille commune à l'administration et à l'espace parent : sidebar fixe (desktop) ou tiroir (mobile). */
export function AppShell({ nav, subtitle, title, children }: { nav: NavItem[]; subtitle: string; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const { role } = useAuth();

  useEffect(() => setOpen(false), [location]);

  return (
    <div className="min-h-screen bg-mist-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-brand-900 lg:block">
        <SidebarContent nav={nav} subtitle={subtitle} />
      </aside>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div className="absolute inset-0 bg-brand-900/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-brand-900 shadow-lift"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.22 }}
            >
              <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-3 rounded-lg p-2 text-brand-200 hover:bg-white/10" aria-label="Fermer le menu">
                <X className="size-5" />
              </button>
              <SidebarContent nav={nav} subtitle={subtitle} onNavigate={() => setOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-mist-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button type="button" onClick={() => setOpen(true)} className="rounded-lg p-2 text-brand-900 hover:bg-mist-100 lg:hidden" aria-label="Ouvrir le menu">
            <Menu className="size-5" />
          </button>
          <p className="truncate text-sm font-semibold text-mist-500">{title}</p>
          <div className="ml-auto flex items-center gap-3">
            {role && <span className="hidden rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 sm:inline">{ROLE_LABELS[role]}</span>}
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
