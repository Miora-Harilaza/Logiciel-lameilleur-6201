import type { ReactNode } from "react";
import { Redirect } from "wouter";
import { ShieldAlert } from "lucide-react";
import { homePathFor, useAuth } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";
import { EmptyState } from "@/components/ui/misc";

interface RouteGuardProps {
  /** Permission exigée ; sans elle, tout compte connecté passe. */
  permission?: Permission;
  /** Parent : ne voit que l'espace parent. */
  area: "admin" | "parent";
  children: ReactNode;
}

/** Protège une page : connexion obligatoire, bon espace selon le rôle, permission requise. */
export function RouteGuard({ permission, area, children }: RouteGuardProps) {
  const { account, role, can } = useAuth();

  if (!account || !role) return <Redirect to="/connexion" />;

  if (area === "admin" && role === "parent") return <Redirect to="/espace-parent" />;
  if (area === "parent" && role !== "parent") return <Redirect to="/admin" />;

  if (permission && !can(permission)) {
    return (
      <div className="card m-auto max-w-lg">
        <EmptyState
          icon={ShieldAlert}
          title="Accès refusé"
          description="Votre rôle ne donne pas accès à cette page. Contactez l'administrateur si vous pensez qu'il s'agit d'une erreur."
          action={
            <a href={homePathFor(role)} className="btn-primary">
              Retour à mon tableau de bord
            </a>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}
