import { useState, type ReactNode } from "react";
import { Database, DatabaseBackup, Download, HardDriveDownload, RefreshCw } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, PageHeader } from "@/components/ui/misc";
import { errorMessage, useToast } from "@/components/ui/toast";
import { downloadBackupFile, useBackups, useBackupStatus, useCreateBackup, useSyncStatus } from "@/queries/backups";

export default function AdminBackupsPage() {
  return (
    <RouteGuard area="admin" permission="backup.manage">
      <AdminLayout title="Sauvegarde">
        <BackupsView />
      </AdminLayout>
    </RouteGuard>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-mist-200 bg-white p-5 shadow-sm">{children}</div>;
}

interface BackupRow {
  id: string;
  createdAt: string;
  kind: "manual" | "auto";
  label: string;
  sizeKb: number;
}

function formatDateTime(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "Jamais";
}

function BackupsView() {
  const toast = useToast();
  const status = useBackupStatus();
  const backups = useBackups();
  const sync = useSyncStatus();
  const create = useCreateBackup();
  const [downloading, setDownloading] = useState<string | null>(null);

  async function handleCreate() {
    try {
      const backup = await create.mutateAsync({});
      await downloadBackupFile(backup.id);
      toast.success("Sauvegarde créée et exportée en JSON.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function handleDownload(id: string) {
    setDownloading(id);
    try {
      await downloadBackupFile(id);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDownloading(null);
    }
  }

  const columns: Column<BackupRow>[] = [
    { key: "date", header: "Date", sortValue: (b) => b.createdAt, render: (b) => <span className="whitespace-nowrap">{formatDateTime(b.createdAt)}</span> },
    { key: "label", header: "Libellé", sortValue: (b) => b.label, render: (b) => <span className="text-brand-900">{b.label}</span> },
    {
      key: "kind",
      header: "Type",
      sortValue: (b) => b.kind,
      render: (b) => (b.kind === "auto" ? <Badge tone="slate">Automatique</Badge> : <Badge tone="blue">Manuelle</Badge>),
    },
    { key: "size", header: "Taille", sortValue: (b) => b.sizeKb, render: (b) => <span>{b.sizeKb} Ko</span> },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (b) => (
        <button
          type="button"
          className="btn-ghost"
          disabled={downloading === b.id}
          onClick={() => handleDownload(b.id)}
          aria-label={`Télécharger ${b.label}`}
        >
          <Download className="size-4" /> {downloading === b.id ? "Téléchargement…" : "JSON"}
        </button>
      ),
    },
  ];

  const connected = status.data?.connected;
  const syncText =
    sync.state === "saving"
      ? "Enregistrement en cours…"
      : sync.state === "error"
        ? `Échec de l'enregistrement, nouvel essai automatique. ${sync.error ?? ""}`
        : sync.lastSavedAt
          ? `Dernier enregistrement : ${formatDateTime(sync.lastSavedAt)}`
          : "Aucune modification depuis l'ouverture.";

  return (
    <>
      <PageHeader
        title="Base de données et sauvegardes"
        description="Les données de l'école sont stockées sur Neon PostgreSQL. Une sauvegarde est une copie complète, téléchargeable en JSON."
        actions={
          <button type="button" className="btn-primary" disabled={create.isPending} onClick={handleCreate}>
            <HardDriveDownload className="size-4" /> {create.isPending ? "Sauvegarde…" : "Sauvegarder et exporter JSON"}
          </button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2 text-brand-900">
            <Database className="size-5" />
            <p className="font-semibold">Connexion Neon PostgreSQL</p>
          </div>
          <p className="mt-3">
            {status.isLoading ? (
              <Badge tone="slate">Vérification…</Badge>
            ) : connected ? (
              <Badge tone="green">Connectée</Badge>
            ) : (
              <Badge tone="red">Hors ligne</Badge>
            )}
          </p>
          {status.data?.host && <p className="mt-2 break-all text-xs text-mist-500">{status.data.host}</p>}
          {status.data?.error && <p className="mt-2 text-xs text-red-600">{status.data.error}</p>}
          <p className="mt-2 text-xs text-mist-500">{syncText}</p>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-brand-900">
            <RefreshCw className="size-5" />
            <p className="font-semibold">Sauvegarde automatique</p>
          </div>
          <p className="mt-3 text-sm text-brand-900">Quotidienne</p>
          <p className="mt-2 text-xs text-mist-500">
            Une copie est faite au premier accès de la journée, si aucune sauvegarde automatique n'a été faite depuis 24 h.
          </p>
          <p className="mt-2 text-xs text-mist-500">Dernière : {formatDateTime(status.data?.lastAutoBackupAt ?? null)}</p>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-brand-900">
            <DatabaseBackup className="size-5" />
            <p className="font-semibold">Conservation</p>
          </div>
          <p className="mt-3 text-sm text-brand-900">Toutes les sauvegardes sont conservées.</p>
          <p className="mt-2 text-xs text-mist-500">Nombre : {backups.data?.length ?? 0}</p>
          <p className="mt-2 text-xs text-mist-500">Dernière : {formatDateTime(status.data?.lastBackupAt ?? null)}</p>
        </Card>
      </div>

      <div className="mt-6">
        <DataTable
          rows={(backups.data ?? []) as BackupRow[]}
          rowKey={(b) => b.id}
          columns={columns}
          searchText={(b) => `${b.label} ${b.kind}`}
          searchPlaceholder="Rechercher une sauvegarde…"
          pageSize={20}
          defaultSortKey="date"
          emptyIcon={DatabaseBackup}
          emptyTitle="Aucune sauvegarde"
          emptyDescription="Cliquez sur « Sauvegarder maintenant » pour créer la première copie."
        />
      </div>
    </>
  );
}
