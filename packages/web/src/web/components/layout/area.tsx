import type { ReactNode } from "react";
import { LayoutDashboard, Users, School, Wallet, ClipboardList, Baby, BookOpen, CalendarDays, DatabaseBackup, UserPlus, Settings } from "lucide-react";
import { AppShell, type NavItem } from "./app-shell";
import { useAuth } from "@/lib/auth";
import { can, type Permission } from "@/lib/permissions";

const ADMIN_NAV: (NavItem & { permission: Permission })[] = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, permission: "dashboard.read", matchChildren: false },
  { href: "/admin/eleves", label: "Élèves", icon: Users, permission: "students.read" },
  { href: "/admin/classes", label: "Classes", icon: School, permission: "classes.read" },
  { href: "/admin/notes", label: "Notes & matières", icon: BookOpen, permission: "grades.read" },
  { href: "/admin/evenements", label: "Événements", icon: CalendarDays, permission: "events.write" },
  { href: "/admin/ecolage", label: "Écolage", icon: Wallet, permission: "fees.read" },
  { href: "/admin/inscriptions", label: "Inscriptions", icon: ClipboardList, permission: "inscriptions.read" },
  { href: "/admin/comptes", label: "Demandes de compte", icon: UserPlus, permission: "accounts.read" },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings, permission: "accounts.password" },
  { href: "/admin/sauvegarde", label: "Sauvegarde", icon: DatabaseBackup, permission: "backup.manage" },
];

/** Coquille de l'espace administration, avec les liens visibles selon le rôle connecté. */
export function AdminLayout({ title, children }: { title: string; children: ReactNode }) {
  const { role } = useAuth();
  const nav = ADMIN_NAV.filter((item) => can(role, item.permission));
  return (
    <AppShell nav={nav} subtitle="Administration" title={title}>
      {children}
    </AppShell>
  );
}

const PARENT_NAV: NavItem[] = [{ href: "/espace-parent", label: "Mes enfants", icon: Baby, matchChildren: false }];

/** Coquille de l'espace parent. */
export function ParentLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <AppShell nav={PARENT_NAV} subtitle="Espace parent" title={title}>
      {children}
    </AppShell>
  );
}
