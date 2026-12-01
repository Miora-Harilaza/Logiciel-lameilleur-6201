import { useMemo, useState } from "react";
import { Power, ShieldCheck, UserPlus, Ban } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useAccountRequests, useActivateAccountRequest, useCancelAccountRequest, useValidateAccountRequest } from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { ROLE_LABELS, can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";
import type { AccountRequest, AccountRequestStatus } from "@/lib/types";

export default function AdminAccountRequestsPage() {
  return (
    <RouteGuard area="admin" permission="accounts.read">
      <AdminLayout title="Demandes de compte">
        <AccountRequestsView />
      </AdminLayout>
    </RouteGuard>
  );
}

const STATUS_LABEL: Record<AccountRequestStatus, string> = {
  en_attente: "En attente",
  validé: "Validé",
  activé: "Activé",
  annulé: "Annulé",
};

const STATUS_TONE: Record<AccountRequestStatus, "amber" | "blue" | "green" | "slate"> = {
  en_attente: "amber",
  validé: "blue",
  activé: "green",
  annulé: "slate",
};

type PendingAction = { request: AccountRequest; kind: "cancel" } | null;

function AccountRequestsView() {
  const { role } = useAuth();
  const toast = useToast();
  const requests = useAccountRequests();
  const validate = useValidateAccountRequest();
  const activate = useActivateAccountRequest();
  const cancel = useCancelAccountRequest();

  const [statusFilter, setStatusFilter] = useState("");
  const [confirming, setConfirming] = useState<PendingAction>(null);

  const canValidate = can(role, "accounts.validate");
  const canActivate = can(role, "accounts.activate");
  const canCancel = can(role, "accounts.cancel");

  const all = useMemo(() => requests.data ?? [], [requests.data]);
  const rows = useMemo(() => all.filter((r) => !statusFilter || r.status === statusFilter), [all, statusFilter]);
  const pendingCount = all.filter((r) => r.status === "en_attente").length;

  async function run(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      toast.success(success);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const columns: Column<AccountRequest>[] = [
    {
      key: "name",
      header: "Nom",
      sortValue: (r) => `${r.lastName} ${r.firstName}`,
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-900">
            {r.firstName} {r.lastName}
          </p>
          <p className="text-xs text-mist-500">{r.email}</p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Téléphone",
      sortValue: (r) => r.phone,
      render: (r) => r.phone || <span className="text-mist-400">—</span>,
    },
    {
      key: "role",
      header: "Rôle demandé",
      sortValue: (r) => ROLE_LABELS[r.requestedRole],
      render: (r) => ROLE_LABELS[r.requestedRole],
    },
    {
      key: "submittedAt",
      header: "Déposée le",
      sortValue: (r) => r.submittedAt,
      render: (r) => <span className="whitespace-nowrap text-mist-600">{formatDateTime(r.submittedAt)}</span>,
    },
    {
      key: "status",
      header: "Statut",
      sortValue: (r) => STATUS_LABEL[r.status],
      render: (r) => <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>,
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (r) => {
        const showValidate = canValidate && r.status === "en_attente";
        const showActivate = canActivate && r.status === "validé";
        const showCancel = canCancel && (r.status === "en_attente" || r.status === "validé");
        if (!showValidate && !showActivate && !showCancel) return null;
        const name = `${r.firstName} ${r.lastName}`;
        return (
          <div className="flex justify-end gap-2">
            {showValidate && (
              <button
                type="button"
                className="btn-secondary px-2.5 py-1 text-xs"
                aria-label={`Valider la demande de ${name}`}
                disabled={validate.isPending}
                onClick={() => run(() => validate.mutateAsync(r.id), `Demande de ${name} validée.`)}
              >
                <ShieldCheck className="size-3.5" /> Valider
              </button>
            )}
            {showActivate && (
              <button
                type="button"
                className="btn-primary px-2.5 py-1 text-xs"
                aria-label={`Activer le compte de ${name}`}
                disabled={activate.isPending}
                onClick={() => run(() => activate.mutateAsync(r.id), `Compte de ${name} activé.`)}
              >
                <Power className="size-3.5" /> Activer
              </button>
            )}
            {showCancel && (
              <button
                type="button"
                className="btn-ghost px-2.5 py-1 text-xs text-red-600"
                aria-label={`Annuler la demande de ${name}`}
                onClick={() => setConfirming({ request: r, kind: "cancel" })}
              >
                <Ban className="size-3.5" /> Annuler
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const confirmName = confirming ? `${confirming.request.firstName} ${confirming.request.lastName}` : "";

  return (
    <>
      <PageHeader
        title="Demandes de compte"
        description={`${pendingCount} demande(s) en attente de validation. Une demande validée doit être activée avant la connexion.`}
      />

      <DataTable<AccountRequest>
        rows={rows}
        columns={columns}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.firstName} ${r.lastName} ${r.email} ${r.phone} ${ROLE_LABELS[r.requestedRole]}`}
        searchPlaceholder="Rechercher une demande…"
        isLoading={requests.isLoading}
        defaultSortKey="submittedAt"
        defaultSortDir="desc"
        filters={
          <select className="input w-auto" aria-label="Filtrer par statut" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tous les statuts</option>
            {(Object.keys(STATUS_LABEL) as AccountRequestStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        }
        emptyIcon={UserPlus}
        emptyTitle="Aucune demande de compte"
        emptyDescription="Les demandes déposées depuis la page « Créer un compte » apparaîtront ici."
      />

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={async () => {
          if (!confirming) return;
          await run(() => cancel.mutateAsync(confirming.request.id), `Demande de ${confirmName} annulée.`);
          setConfirming(null);
        }}
        title="Annuler la demande de compte ?"
        message={`La demande de ${confirmName} sera annulée et ne pourra plus être activée. L'adresse e-mail pourra être utilisée pour une nouvelle demande.`}
        confirmLabel="Annuler la demande"
        pending={cancel.isPending}
      />
    </>
  );
}
