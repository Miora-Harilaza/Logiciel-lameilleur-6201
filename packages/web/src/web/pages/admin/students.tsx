import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Archive, ArchiveRestore, Download, FileDown, Pencil, Plus, Trash2, Users, Eye } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Avatar, Badge, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useArchiveStudent, useCharges, useClasses, useDeleteStudent, useRestoreStudent, useStudents, usePayments } from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { ageFrom, formatAr, initials } from "@/lib/format";
import { levelLabel, SCHOOL_INFO } from "@/lib/levels";
import { downloadXlsx } from "@/lib/exports";
import { printStudentsReport } from "@/lib/print";
import { StudentFormModal } from "./student-form";
import type { Student } from "@/lib/types";

export default function StudentsPage() {
  return (
    <RouteGuard area="admin" permission="students.read">
      <AdminLayout title="Élèves">
        <StudentsView />
      </AdminLayout>
    </RouteGuard>
  );
}

function StudentsView() {
  const { role } = useAuth();
  const [, navigate] = useLocation();
  const toast = useToast();
  const students = useStudents();
  const classes = useClasses();
  const charges = useCharges();
  const payments = usePayments();
  const archive = useArchiveStudent();
  const restore = useRestoreStudent();
  const remove = useDeleteStudent();

  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [formOpen, setFormOpen] = useState<null | { student?: Student }>(null);
  const [confirm, setConfirm] = useState<null | { kind: "archive" | "restore" | "delete"; student: Student }>(null);

  const canWrite = can(role, "students.write");
  const classById = useMemo(() => Object.fromEntries((classes.data ?? []).map((c) => [c.id, c])), [classes.data]);
  const className = (s: Student) => (s.classId ? classById[s.classId]?.name ?? "—" : "Non affecté");

  const balanceByStudent = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of charges.data ?? []) map[c.studentId] = (map[c.studentId] ?? 0) + c.remaining;
    return map;
  }, [charges.data]);
  const chargesDueByStudent = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of charges.data ?? []) map[c.studentId] = (map[c.studentId] ?? 0) + c.amountDue;
    return map;
  }, [charges.data]);
  const paidStudentIds = useMemo(() => new Set((payments.data ?? []).map((p) => p.studentId)), [payments.data]);
  const activeCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of students.data ?? []) if (s.status === "actif" && s.classId) map[s.classId] = (map[s.classId] ?? 0) + 1;
    return map;
  }, [students.data]);

  const rows = useMemo(
    () =>
      (students.data ?? []).filter(
        (s) => (!classFilter || (classFilter === "none" ? !s.classId : s.classId === classFilter)) && (!statusFilter || s.status === statusFilter),
      ),
    [students.data, classFilter, statusFilter],
  );

  const columns: Column<Student>[] = [
    {
      key: "name",
      header: "Élève",
      sortValue: (s) => `${s.lastName} ${s.firstName}`,
      render: (s) => (
        <div className="flex items-center gap-3">
          <Avatar initials={initials(s.firstName, s.lastName)} color={s.photoColor} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-brand-900">{s.lastName} {s.firstName}</p>
            <p className="text-xs text-mist-500">{s.matricule}</p>
          </div>
        </div>
      ),
    },
    { key: "age", header: "Âge", sortValue: (s) => ageFrom(s.birthDate), render: (s) => `${ageFrom(s.birthDate)} ans` },
    { key: "class", header: "Classe", sortValue: (s) => className(s), render: (s) => <span>{className(s)}{s.classId && classById[s.classId] ? <span className="ml-2 text-xs text-mist-500">{levelLabel(classById[s.classId]!.level)}</span> : null}</span> },
    {
      key: "balance",
      header: "Reste dû",
      sortValue: (s) => balanceByStudent[s.id] ?? 0,
      render: (s) => (s.exempt ? <Badge tone="sun">Exonéré</Badge> : <span className={(balanceByStudent[s.id] ?? 0) > 0 ? "font-semibold text-red-600" : "text-mist-600"}>{formatAr(balanceByStudent[s.id] ?? 0)}</span>),
    },
    {
      key: "status",
      header: "Statut",
      sortValue: (s) => s.status,
      render: (s) => <Badge tone={s.status === "actif" ? "green" : "slate"}>{s.status}</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (s) => {
        const hasPayments = paidStudentIds.has(s.id);
        return (
          <div className="flex justify-end gap-1">
            <Link href={`/admin/eleves/${s.id}`} className="rounded-lg p-2 text-brand-700 hover:bg-brand-50" aria-label={`Voir ${s.firstName} ${s.lastName}`} title="Voir la fiche" onClick={(e) => e.stopPropagation()}>
              <Eye className="size-4" />
            </Link>
            {canWrite && (
              <>
                <button type="button" className="rounded-lg p-2 text-mist-600 hover:bg-mist-100" aria-label={`Modifier ${s.firstName} ${s.lastName}`} title="Modifier" onClick={(e) => { e.stopPropagation(); setFormOpen({ student: s }); }}>
                  <Pencil className="size-4" />
                </button>
                {s.status === "actif" ? (
                  <button type="button" className="rounded-lg p-2 text-mist-600 hover:bg-mist-100" aria-label={`Archiver ${s.firstName} ${s.lastName}`} title="Archiver" onClick={(e) => { e.stopPropagation(); setConfirm({ kind: "archive", student: s }); }}>
                    <Archive className="size-4" />
                  </button>
                ) : (
                  <button type="button" className="rounded-lg p-2 text-mist-600 hover:bg-mist-100" aria-label={`Restaurer ${s.firstName} ${s.lastName}`} title="Restaurer" onClick={(e) => { e.stopPropagation(); setConfirm({ kind: "restore", student: s }); }}>
                    <ArchiveRestore className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Supprimer ${s.firstName} ${s.lastName}`}
                  title={hasPayments ? "Suppression impossible : des paiements sont enregistrés" : "Supprimer"}
                  disabled={hasPayments}
                  onClick={(e) => { e.stopPropagation(); setConfirm({ kind: "delete", student: s }); }}
                >
                  <Trash2 className="size-4" />
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  async function runConfirm() {
    if (!confirm) return;
    const { kind, student } = confirm;
    try {
      if (kind === "archive") {
        await archive.mutateAsync(student.id);
        toast.success(`${student.firstName} a été archivé(e).`);
      } else if (kind === "restore") {
        await restore.mutateAsync(student.id);
        toast.success(`${student.firstName} a été restauré(e).`);
      } else {
        await remove.mutateAsync(student.id);
        toast.success("Fiche supprimée.");
      }
      setConfirm(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  function exportRows() {
    return rows.map((s) => {
      const due = (chargesDueByStudent[s.id] ?? 0);
      const balance = balanceByStudent[s.id] ?? 0;
      return { student: s, className: className(s), due, paid: due - balance, balance };
    });
  }

  const busy = archive.isPending || restore.isPending || remove.isPending;
  const counts = { total: students.data?.length ?? 0, active: (students.data ?? []).filter((s) => s.status === "actif").length };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Élèves"
        description={`${counts.active} élève(s) actif(s) sur ${counts.total} fiche(s) · année ${SCHOOL_INFO.schoolYear}`}
        actions={
          <>
            <button type="button" className="btn-secondary" disabled={rows.length === 0} onClick={() => { downloadXlsx(`eleves-${new Date().toISOString().slice(0, 10)}.xlsx`, "Élèves", exportRows(), [
              { header: "Matricule", value: (r) => r.student.matricule },
              { header: "Nom", value: (r) => r.student.lastName },
              { header: "Prénom", value: (r) => r.student.firstName },
              { header: "Sexe", value: (r) => r.student.gender },
              { header: "Naissance", value: (r) => r.student.birthDate },
              { header: "Classe", value: (r) => r.className },
              { header: "Statut", value: (r) => r.student.status },
              { header: "Reste dû (Ar)", value: (r) => r.balance },
            ]); toast.success("Export Excel téléchargé."); }}>
              <Download className="size-4" /> Excel
            </button>
            <button type="button" className="btn-secondary" disabled={rows.length === 0} onClick={() => printStudentsReport(exportRows())}>
              <FileDown className="size-4" /> PDF
            </button>
            {canWrite && (
              <button type="button" className="btn-primary" onClick={(e) => { e.stopPropagation(); setFormOpen({}); }}>
                <Plus className="size-4" /> Nouvel élève
              </button>
            )}
          </>
        }
      />
      <DataTable
        rows={students.data ?? []}
        isLoading={students.isLoading}
        columns={columns}
        rowKey={(s) => s.id}
        searchText={(s) => `${s.firstName} ${s.lastName} ${s.matricule} ${className(s)}`}
        searchPlaceholder="Rechercher un élève, un matricule, une classe…"
        onRowClick={(s) => navigate(`/admin/eleves/${s.id}`)}
        defaultSortKey="name"
        emptyIcon={Users}
        emptyTitle="Aucun élève enregistré"
        emptyDescription="Ajoutez le premier élève pour commencer le suivi de l'école."
        emptyAction={canWrite ? <button type="button" className="btn-primary" onClick={(e) => { e.stopPropagation(); setFormOpen({}); }}><Plus className="size-4" /> Nouvel élève</button> : undefined}
        filters={
          <div className="flex flex-wrap gap-3">
            <select aria-label="Filtrer par classe" className="input w-auto min-w-44" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
              <option value="">Toutes les classes</option>
              <option value="none">Non affecté</option>
              {(classes.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select aria-label="Filtrer par statut" className="input w-auto min-w-36" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Tous les statuts</option>
              <option value="actif">Actifs</option>
              <option value="archivé">Archivés</option>
            </select>
          </div>
        }
      />
      <p className="text-xs text-mist-500">Les exports Excel et PDF reprennent les filtres « classe » et « statut ».</p>

      {formOpen && (
        <StudentFormModal
          student={formOpen.student}
          classes={classes.data ?? []}
          counts={activeCounts}
          onClose={() => setFormOpen(null)}
        />
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        pending={busy}
        tone={confirm?.kind === "archive" ? "primary" : "danger"}
        title={confirm?.kind === "delete" ? "Supprimer la fiche élève ?" : confirm?.kind === "restore" ? "Restaurer l'élève ?" : "Archiver l'élève ?"}
        confirmLabel={confirm?.kind === "delete" ? "Supprimer" : confirm?.kind === "restore" ? "Restaurer" : "Archiver"}
        message={
          confirm ? (
            confirm.kind === "delete" ? (
              <>La fiche de <strong>{confirm.student.firstName} {confirm.student.lastName}</strong> sera supprimée définitivement. Cette action est irréversible.</>
            ) : confirm.kind === "restore" ? (
              <><strong>{confirm.student.firstName} {confirm.student.lastName}</strong> redevient un élève actif.</>
            ) : (
              <><strong>{confirm.student.firstName} {confirm.student.lastName}</strong> sort des effectifs actifs. Son historique de paiements est conservé.</>
            )
          ) : null
        }
      />
    </div>
  );
}
