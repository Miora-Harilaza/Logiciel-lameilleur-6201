import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Eye, Pencil, Plus, School, Trash2 } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useClasses, useDeleteClass, useStudents, useTeachers } from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { levelLabel, LEVEL_OPTIONS } from "@/lib/levels";
import { percent } from "@/lib/format";
import { ClassFormModal } from "./class-form";
import type { SchoolClass } from "@/lib/types";

export default function AdminClassesPage() {
  return (
    <RouteGuard area="admin" permission="classes.read">
      <AdminLayout title="Classes">
        <ClassesView />
      </AdminLayout>
    </RouteGuard>
  );
}

function ClassesView() {
  const { role } = useAuth();
  const toast = useToast();
  const classes = useClasses();
  const teachers = useTeachers();
  const students = useStudents();
  const remove = useDeleteClass();

  const [levelFilter, setLevelFilter] = useState("");
  const [form, setForm] = useState<null | { item?: SchoolClass }>(null);
  const [toDelete, setToDelete] = useState<SchoolClass | null>(null);

  const canWrite = can(role, "classes.write");
  const teacherById = useMemo(() => Object.fromEntries((teachers.data ?? []).map((t) => [t.id, t])), [teachers.data]);
  const activeByClass = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of students.data ?? []) if (s.status === "actif" && s.classId) map[s.classId] = (map[s.classId] ?? 0) + 1;
    return map;
  }, [students.data]);
  // Seuls les enseignants (pas le personnel administratif) peuvent tenir une classe.
  const teachingStaff = useMemo(() => (teachers.data ?? []).filter((t) => t.type === "enseignant"), [teachers.data]);

  const rows = useMemo(() => (classes.data ?? []).filter((c) => !levelFilter || c.level === levelFilter), [classes.data, levelFilter]);

  const columns: Column<SchoolClass>[] = [
    {
      key: "name",
      header: "Classe",
      sortValue: (c) => c.name,
      render: (c) => (
        <Link href={`/admin/classes/${c.id}`} className="font-semibold text-brand-900 hover:underline">
          {c.name}
        </Link>
      ),
    },
    { key: "level", header: "Niveau", sortValue: (c) => levelLabel(c.level), render: (c) => <Badge tone="blue">{levelLabel(c.level)}</Badge> },
    {
      key: "teacher",
      header: "Enseignant(e)",
      sortValue: (c) => (c.teacherId ? `${teacherById[c.teacherId]?.lastName ?? ""}` : "zzz"),
      render: (c) => (c.teacherId && teacherById[c.teacherId] ? `${teacherById[c.teacherId]!.firstName} ${teacherById[c.teacherId]!.lastName}` : <span className="text-mist-500">Non assigné(e)</span>),
    },
    {
      key: "capacity",
      header: "Effectif",
      sortValue: (c) => activeByClass[c.id] ?? 0,
      render: (c) => {
        const count = activeByClass[c.id] ?? 0;
        const full = count >= c.capacity;
        return (
          <div className="min-w-[140px]">
            <p className={`text-sm font-semibold ${full ? "text-red-600" : "text-brand-900"}`}>
              {count} / {c.capacity} {full && <span className="text-xs font-bold">· complète</span>}
            </p>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-mist-200">
              <div className={`h-full rounded-full ${full ? "bg-red-500" : "bg-brand-600"}`} style={{ width: `${Math.min(100, percent(count, c.capacity))}%` }} />
            </div>
          </div>
        );
      },
    },
    { key: "room", header: "Salle", sortValue: (c) => c.room, render: (c) => c.room || "—" },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (c) => (
        <div className="flex justify-end gap-1">
          <Link href={`/admin/classes/${c.id}`} className="rounded-lg p-2 text-brand-700 hover:bg-brand-50" aria-label={`Voir ${c.name}`} title="Voir la classe">
            <Eye className="size-4" />
          </Link>
          {canWrite && (
            <>
              <button type="button" className="rounded-lg p-2 text-mist-600 hover:bg-mist-100" aria-label={`Modifier ${c.name}`} title="Modifier" onClick={() => setForm({ item: c })}>
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={`Supprimer ${c.name}`}
                title={(activeByClass[c.id] ?? 0) > 0 ? "Suppression impossible : la classe contient des élèves" : "Supprimer"}
                disabled={(activeByClass[c.id] ?? 0) > 0}
                onClick={() => setToDelete(c)}
              >
                <Trash2 className="size-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success(`${toDelete.name} a été supprimée.`);
      setToDelete(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const totalCapacity = (classes.data ?? []).reduce((s, c) => s + c.capacity, 0);
  const totalActive = Object.values(activeByClass).reduce((s, n) => s + n, 0);

  return (
    <>
      <PageHeader
        title="Classes"
        description={`${classes.data?.length ?? 0} classes · ${totalActive} élèves actifs sur ${totalCapacity} places`}
        actions={
          canWrite && (
            <button type="button" className="btn-primary" onClick={() => setForm({})}>
              <Plus className="size-4" /> Nouvelle classe
            </button>
          )
        }
      />

      <DataTable
        rows={rows}
        rowKey={(c) => c.id}
        columns={columns}
        searchText={(c) => `${c.name} ${levelLabel(c.level)} ${c.room} ${teacherById[c.teacherId ?? ""]?.lastName ?? ""}`}
        searchPlaceholder="Rechercher une classe, un enseignant…"
        isLoading={classes.isLoading}
        defaultSortKey="name"
        emptyIcon={School}
        emptyTitle="Aucune classe"
        emptyDescription="Créez une classe pour commencer à affecter les élèves."
        emptyAction={canWrite ? <button type="button" className="btn-primary" onClick={() => setForm({})}>Créer une classe</button> : undefined}
        filters={
          <select className="input w-auto" aria-label="Filtrer par niveau" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
            <option value="">Tous les niveaux</option>
            {LEVEL_OPTIONS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        }
      />

      {form && <ClassFormModal item={form.item} teachers={teachingStaff} activeCount={form.item ? activeByClass[form.item.id] ?? 0 : 0} onClose={() => setForm(null)} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        pending={remove.isPending}
        title="Supprimer la classe ?"
        confirmLabel="Supprimer"
        message={<>La classe <strong>{toDelete?.name}</strong> sera supprimée définitivement. Cette action est irréversible.</>}
      />
    </>
  );
}
