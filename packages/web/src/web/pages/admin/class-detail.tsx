import { useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, FileSearch, Pencil, Users, UserRound, DoorOpen } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { Avatar, Badge, EmptyState, PageHeader, Skeleton, StatCard } from "@/components/ui/misc";
import { useAttendance, useClassItem, useStudents, useTeachers } from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { ageFrom, initials, percent } from "@/lib/format";
import { levelLabel } from "@/lib/levels";
import { ClassFormModal } from "./class-form";

export default function AdminClassDetailPage() {
  return (
    <RouteGuard area="admin" permission="classes.read">
      <AdminLayout title="Fiche classe">
        <ClassDetailView />
      </AdminLayout>
    </RouteGuard>
  );
}

function ClassDetailView() {
  const { id = "" } = useParams<{ id: string }>();
  const { role } = useAuth();
  const cls = useClassItem(id);
  const teachers = useTeachers();
  const students = useStudents();
  const attendance = useAttendance();
  const [editing, setEditing] = useState(false);

  const members = useMemo(
    () => (students.data ?? []).filter((s) => s.classId === id && s.status === "actif").sort((a, b) => a.lastName.localeCompare(b.lastName)),
    [students.data, id],
  );
  const attendanceRows = useMemo(() => {
    const ids = new Set(members.map((m) => m.id));
    return (attendance.data ?? []).filter((a) => ids.has(a.studentId));
  }, [attendance.data, members]);

  if (cls.isLoading || students.isLoading) {
    return <div className="space-y-6"><Skeleton className="h-32" /><Skeleton className="h-96" /></div>;
  }
  const c = cls.data;
  if (!c) {
    return (
      <div className="card mx-auto max-w-lg">
        <EmptyState icon={FileSearch} title="Classe introuvable" description="Cette classe n'existe pas ou a été supprimée." action={<Link href="/admin/classes" className="btn-primary">Retour aux classes</Link>} />
      </div>
    );
  }

  const teacher = teachers.data?.find((t) => t.id === c.teacherId);
  const present = attendanceRows.filter((a) => a.status === "present").length;
  const rate = percent(present, attendanceRows.length);
  const full = members.length >= c.capacity;
  const canWrite = can(role, "classes.write");

  return (
    <div className="space-y-6">
      <Link href="/admin/classes" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline">
        <ArrowLeft className="size-4" /> Retour aux classes
      </Link>

      <PageHeader
        title={c.name}
        description={`${levelLabel(c.level)} · ${c.schoolYear}`}
        actions={canWrite && <button type="button" className="btn-primary" onClick={() => setEditing(true)}><Pencil className="size-4" /> Modifier</button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Effectif" value={`${members.length} / ${c.capacity}`} icon={Users} tone={full ? "red" : "blue"} hint={full ? "Classe complète" : `${c.capacity - members.length} place(s) disponible(s)`} />
        <StatCard label="Enseignant(e)" value={teacher ? `${teacher.firstName} ${teacher.lastName}` : "—"} icon={UserRound} tone="sun" hint={teacher?.subject} />
        <StatCard label="Salle" value={c.room || "—"} icon={DoorOpen} tone="slate" />
        <StatCard label="Taux de présence" value={attendanceRows.length ? `${rate} %` : "—"} icon={Users} tone="green" hint={`${attendanceRows.length} pointages`} />
      </div>

      <section className="card p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-bold text-brand-900">Élèves de la classe</h2>
          <Badge tone={full ? "red" : "green"}>{full ? "Complète" : "Places disponibles"}</Badge>
        </div>
        {members.length === 0 ? (
          <EmptyState icon={Users} title="Aucun élève affecté" description="Affectez des élèves à cette classe depuis leur fiche." action={<Link href="/admin/eleves" className="btn-secondary">Voir les élèves</Link>} />
        ) : (
          <ul className="divide-y divide-mist-200">
            {members.map((s) => (
              <li key={s.id}>
                <Link href={`/admin/eleves/${s.id}`} className="flex items-center gap-3 rounded-lg py-3 transition hover:bg-mist-50">
                  <Avatar initials={initials(s.firstName, s.lastName)} color={s.photoColor} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-brand-900">{s.lastName} {s.firstName}</p>
                    <p className="text-xs text-mist-500">{s.matricule} · {ageFrom(s.birthDate)} ans</p>
                  </div>
                  <span className="text-sm text-brand-700">Voir la fiche →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing && (
        <ClassFormModal item={c} teachers={(teachers.data ?? []).filter((t) => t.type === "enseignant")} activeCount={members.length} onClose={() => setEditing(false)} />
      )}
    </div>
  );
}
