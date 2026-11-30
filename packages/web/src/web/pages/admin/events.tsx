import { useMemo, useState } from "react";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useDeleteEvent, useEvents } from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { formatDate, todayIso } from "@/lib/format";
import { EventFormModal } from "./event-form";
import type { SchoolEvent } from "@/lib/types";

export default function AdminEventsPage() {
  return (
    <RouteGuard area="admin" permission="events.write">
      <AdminLayout title="Événements">
        <EventsView />
      </AdminLayout>
    </RouteGuard>
  );
}

function EventsView() {
  const { role } = useAuth();
  const toast = useToast();
  const events = useEvents();
  const remove = useDeleteEvent();
  const [form, setForm] = useState<null | { item?: SchoolEvent }>(null);
  const [toDelete, setToDelete] = useState<SchoolEvent | null>(null);
  const canWrite = can(role, "events.write");

  // À venir d'abord (date croissante), puis les événements passés.
  const rows = useMemo(() => {
    const today = todayIso();
    const list = [...(events.data ?? [])];
    return list.sort((a, b) => {
      const aPast = a.date < today ? 1 : 0;
      const bPast = b.date < today ? 1 : 0;
      if (aPast !== bPast) return aPast - bPast;
      return a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
    });
  }, [events.data]);
  const upcomingCount = rows.filter((e) => e.date >= todayIso()).length;

  const columns: Column<SchoolEvent>[] = [
    { key: "date", header: "Date", sortValue: (e) => e.date, render: (e) => <span className="whitespace-nowrap">{formatDate(e.date)} · {e.time}</span> },
    {
      key: "title",
      header: "Événement",
      sortValue: (e) => e.title,
      render: (e) => (
        <div>
          <p className="font-semibold text-brand-900">{e.title}</p>
          <p className="text-xs text-mist-500">{e.location}</p>
        </div>
      ),
    },
    { key: "category", header: "Catégorie", sortValue: (e) => e.category, render: (e) => <Badge tone="blue">{e.category}</Badge> },
    {
      key: "status",
      header: "Statut",
      sortValue: (e) => e.date,
      render: (e) => (e.date < todayIso() ? <Badge tone="slate">Passé</Badge> : <Badge tone="green">À venir</Badge>),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (e) =>
        canWrite && (
          <div className="flex justify-end gap-1">
            <button type="button" className="rounded-lg p-2 text-mist-600 hover:bg-mist-100" aria-label={`Modifier ${e.title}`} title="Modifier" onClick={() => setForm({ item: e })}>
              <Pencil className="size-4" />
            </button>
            <button type="button" className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Supprimer ${e.title}`} title="Supprimer" onClick={() => setToDelete(e)}>
              <Trash2 className="size-4" />
            </button>
          </div>
        ),
    },
  ];

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success(`${toDelete.title} a été supprimé.`);
      setToDelete(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title="Événements à venir"
        description={`${upcomingCount} à venir · ${rows.length} au total`}
        actions={
          canWrite && (
            <button type="button" className="btn-primary" onClick={() => setForm({})}>
              <Plus className="size-4" /> Nouvel événement
            </button>
          )
        }
      />

      <DataTable
        rows={rows}
        rowKey={(e) => e.id}
        columns={columns}
        searchText={(e) => `${e.title} ${e.location} ${e.category}`}
        searchPlaceholder="Rechercher un événement…"
        pageSize={20}
        defaultSortKey="date"
        emptyIcon={CalendarDays}
        emptyTitle="Aucun événement"
        emptyDescription="Ajoutez les prochains événements : ils apparaîtront sur le site et dans l'espace parent."
      />

      {form && <EventFormModal item={form.item} onClose={() => setForm(null)} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        pending={remove.isPending}
        title="Supprimer l'événement ?"
        confirmLabel="Supprimer"
        message={toDelete ? <>« {toDelete.title} » sera retiré du calendrier public et de l'espace parent.</> : null}
      />
    </>
  );
}
