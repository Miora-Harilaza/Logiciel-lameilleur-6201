import { Link } from "wouter";
import { SearchX } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { EmptyState } from "@/components/ui/misc";

export function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24">
        <EmptyState
          icon={SearchX}
          title="Page introuvable"
          description="Cette adresse n'existe pas ou a été déplacée."
          action={
            <Link href="/" className="btn-primary">
              Retour à l'accueil
            </Link>
          }
        />
      </div>
    </PublicLayout>
  );
}
