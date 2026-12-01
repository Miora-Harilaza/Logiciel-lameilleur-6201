import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { KeyRound, Settings } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, Field, PageHeader } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useManagedAccounts, useSetAccountPassword } from "@/queries/school";
import { zodResolve } from "@/lib/form";
import { ROLE_LABELS } from "@/lib/permissions";
import type { ManagedAccount } from "@/lib/data";

export default function AdminSettingsPage() {
  return (
    <RouteGuard area="admin" permission="accounts.password">
      <AdminLayout title="Paramètres">
        <AccountPasswordsView />
      </AdminLayout>
    </RouteGuard>
  );
}

function AccountPasswordsView() {
  const accounts = useManagedAccounts();
  const [editing, setEditing] = useState<ManagedAccount | null>(null);
  const rows = useMemo(() => accounts.data ?? [], [accounts.data]);

  const columns: Column<ManagedAccount>[] = [
    {
      key: "name",
      header: "Compte",
      sortValue: (a) => a.name,
      render: (a) => (
        <div>
          <p className="font-semibold text-brand-900">{a.name}</p>
          <p className="text-xs text-mist-500">{a.title}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Rôle",
      sortValue: (a) => ROLE_LABELS[a.role],
      render: (a) => ROLE_LABELS[a.role],
    },
    {
      key: "source",
      header: "Type",
      sortValue: (a) => a.source,
      render: (a) => <Badge tone={a.source === "démo" ? "slate" : "blue"}>{a.source === "démo" ? "Compte de démo" : "Compte créé"}</Badge>,
    },
    {
      key: "password",
      header: "Mot de passe",
      sortValue: (a) => (a.customPassword ? "Personnalisé" : "Par défaut"),
      render: (a) => <Badge tone={a.customPassword ? "green" : "amber"}>{a.customPassword ? "Personnalisé" : "Par défaut"}</Badge>,
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (a) => (
        <button type="button" className="btn-secondary px-2.5 py-1 text-xs" aria-label={`Modifier le mot de passe de ${a.name}`} onClick={() => setEditing(a)}>
          <KeyRound className="size-3.5" /> Modifier
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Paramètres"
        description="Mots de passe des comptes de l'espace privé. Un nouveau mot de passe remplace le mot de passe actuel immédiatement."
      />

      <DataTable<ManagedAccount>
        rows={rows}
        columns={columns}
        rowKey={(a) => a.id}
        searchText={(a) => `${a.name} ${a.title} ${ROLE_LABELS[a.role]} ${a.source}`}
        searchPlaceholder="Rechercher un compte…"
        isLoading={accounts.isLoading}
        defaultSortKey="name"
        emptyIcon={Settings}
        emptyTitle="Aucun compte"
        emptyDescription="Les comptes de démonstration et les comptes créés depuis le site apparaîtront ici."
      />

      {editing && <PasswordFormModal account={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

const schema = z
  .object({
    password: z.string().min(8, "Au moins 8 caractères").max(128),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Les mots de passe ne correspondent pas" });

type FormValues = z.infer<typeof schema>;

function PasswordFormModal({ account, onClose }: { account: ManagedAccount; onClose: () => void }) {
  const setPassword = useSetAccountPassword();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolve(schema), defaultValues: { password: "", confirmPassword: "" } });

  async function onSubmit(values: FormValues) {
    try {
      await setPassword.mutateAsync({ accountId: account.id, password: values.password });
      toast.success(`Mot de passe de ${account.name} modifié.`);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const footer = (
    <>
      <button type="button" className="btn-secondary" onClick={onClose}>
        Annuler
      </button>
      <button type="submit" form="password-form" className="btn-primary" disabled={isSubmitting}>
        {isSubmitting ? "Enregistrement…" : "Enregistrer le mot de passe"}
      </button>
    </>
  );

  return (
    <Modal open onClose={onClose} title={`Mot de passe de ${account.name}`} description={`${ROLE_LABELS[account.role]} · les champs marqués d'un * sont obligatoires.`} footer={footer}>
      <form id="password-form" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5">
        <Field label="Nouveau mot de passe *" htmlFor="new-password" error={errors.password?.message}>
          <input
            id="new-password"
            type="password"
            className="input"
            aria-label="Nouveau mot de passe"
            aria-invalid={!!errors.password}
            autoComplete="new-password"
            {...register("password")}
          />
        </Field>
        <Field label="Confirmer le mot de passe *" htmlFor="confirm-password" error={errors.confirmPassword?.message}>
          <input
            id="confirm-password"
            type="password"
            className="input"
            aria-label="Confirmer le nouveau mot de passe"
            aria-invalid={!!errors.confirmPassword}
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
        </Field>
      </form>
    </Modal>
  );
}
