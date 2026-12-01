import { useMemo, useState } from "react";
import { Download, Pencil, Plus, Printer, Trash2, BookOpen } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { levelLabel } from "@/lib/levels";
import { downloadXlsx } from "@/lib/exports";
import { escapeHtml, printDocument } from "@/lib/print";
import { SCHOOL_YEAR } from "@/lib/data";
import {
  useClasses,
  useClassReport,
  useDeleteSubject,
  useGrades,
  useSaveGrade,
  useSubjects,
  useTeachers,
} from "@/queries/school";
import { SubjectFormModal } from "./subject-form";
import type { ClassReport, ReportRow } from "@/lib/data";
import { TERM_LABELS, TERMS, type Grade, type Subject, type Term } from "@/lib/types";

type Tab = "saisie" | "classement" | "matieres";

const TABS: { id: Tab; label: string }[] = [
  { id: "saisie", label: "Saisie" },
  { id: "classement", label: "Classement" },
  { id: "matieres", label: "Matières" },
];

export default function AdminGradesPage() {
  return (
    <RouteGuard area="admin" permission="grades.read">
      <AdminLayout title="Notes & matières">
        <GradesView />
      </AdminLayout>
    </RouteGuard>
  );
}

/** Affichage d'une note : virgule décimale, sans zéros inutiles. */
function noteText(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

function GradesView() {
  const [tab, setTab] = useState<Tab>("saisie");
  const [classChoice, setClassChoice] = useState("");
  const [term, setTerm] = useState<Term>(1);

  const classes = useClasses();
  const classId = classChoice || classes.data?.[0]?.id || "";
  const report = useClassReport(classId, term);

  return (
    <>
      <PageHeader
        title="Notes & matières"
        description={`Année scolaire ${SCHOOL_YEAR} · ${classes.data?.length ?? 0} classes`}
      />

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? "btn-primary" : "btn-secondary"}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab !== "matieres" && (
        <div className="mb-5 flex flex-wrap gap-3">
          <select className="input w-auto" aria-label="Classe" value={classId} onChange={(e) => setClassChoice(e.target.value)}>
            {(classes.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({levelLabel(c.level)})
              </option>
            ))}
          </select>
          <select className="input w-auto" aria-label="Trimestre" value={term} onChange={(e) => setTerm(Number(e.target.value) as Term)}>
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {TERM_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
      )}

      {tab === "saisie" && <EntryTab report={report.data} isLoading={report.isLoading} dataUpdatedAt={report.dataUpdatedAt} term={term} classId={classId} />}
      {tab === "classement" && <RankingTab report={report.data} isLoading={report.isLoading} term={term} />}
      {tab === "matieres" && <SubjectsTab />}
    </>
  );
}

// ---------- Saisie ----------

interface Draft {
  note: string;
  comment: string;
}

function parseNote(raw: string): { value: number | null; error?: string } {
  const text = raw.trim().replace(",", ".");
  if (text === "") return { value: null };
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0 || n > 20) return { value: null, error: "Note entre 0 et 20" };
  return { value: Math.round(n * 100) / 100 };
}

function draftFrom(grade: Grade | undefined): Draft {
  return {
    note: grade?.value !== null && grade?.value !== undefined ? String(grade.value).replace(".", ",") : "",
    comment: grade?.comment ?? "",
  };
}

function EntryTab({
  report,
  isLoading,
  dataUpdatedAt,
  term,
  classId,
}: {
  report: ClassReport | undefined;
  isLoading: boolean;
  dataUpdatedAt: number;
  term: Term;
  classId: string;
}) {
  const { account, role } = useAuth();
  const teachers = useTeachers();
  const [subjectChoice, setSubjectChoice] = useState("");
  const subjects = report?.subjects ?? [];
  const subject = subjects.find((s) => s.id === subjectChoice) ?? subjects[0];

  if (!report || isLoading) return <p className="text-sm text-mist-500">Chargement des notes…</p>;
  if (subjects.length === 0) {
    return <p className="text-sm text-mist-500">Aucune matière pour ce niveau. Ajoutez-les dans l'onglet Matières.</p>;
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select className="input w-auto" aria-label="Matière" value={subject?.id ?? ""} onChange={(e) => setSubjectChoice(e.target.value)}>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {subject && (
          <Badge tone={subject.evaluation === "note" ? "blue" : "amber"}>
            {subject.evaluation === "note" ? "Notes sur 20" : "Observations"}
          </Badge>
        )}
      </div>
      {subject && (
        <SubjectEntry
          key={`${classId}-${term}-${subject.id}-${dataUpdatedAt}`}
          report={report}
          subject={subject}
          term={term}
          canWrite={can(role, "grades.write")}
          recordedBy={teacherIdOf(account?.name, teachers.data ?? [])}
        />
      )}
    </>
  );
}

/** Lien provisoire entre le compte démo et le profil enseignant : correspondance par nom complet. */
function teacherIdOf(accountName: string | undefined, teachers: { id: string; firstName: string; lastName: string }[]): string | null {
  if (!accountName) return null;
  return teachers.find((t) => `${t.firstName} ${t.lastName}` === accountName)?.id ?? null;
}

function SubjectEntry({
  report,
  subject,
  term,
  canWrite,
  recordedBy,
}: {
  report: ClassReport;
  subject: Subject;
  term: Term;
  canWrite: boolean;
  recordedBy: string | null;
}) {
  const save = useSaveGrade();
  const toast = useToast();
  const isNote = subject.evaluation === "note";
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const selectedStudent = report.rows.find((row) => row.student.id === selectedStudentId);

  const initial = useMemo(
    () => Object.fromEntries(report.rows.map((r) => [r.student.id, draftFrom(r.grades[subject.id])])) as Record<string, Draft>,
    [report.rows, subject.id],
  );
  const [drafts, setDrafts] = useState<Record<string, Draft>>(initial);
  const [saving, setSaving] = useState(false);

  function update(studentId: string, patch: Partial<Draft>) {
    setDrafts((d) => ({ ...d, [studentId]: { ...(d[studentId] ?? { note: "", comment: "" }), ...patch } }));
  }

  // État de chaque ligne : modifiée ? erreur de validation ?
  const status = (row: ReportRow) => {
    const draft = drafts[row.student.id] ?? { note: "", comment: "" };
    const saved = row.grades[subject.id];
    const parsed = isNote ? parseNote(draft.note) : { value: null as number | null };
    const savedComment = (saved?.comment ?? "").trim();
    const changed = (isNote && parsed.value !== (saved?.value ?? null)) || draft.comment.trim() !== savedComment;
    let error: string | undefined = parsed.error;
    if (!error && isNote && changed && parsed.value === null) error = "Note requise pour enregistrer";
    return { parsed, changed, error };
  };

  const rows = report.rows;
  const pending = rows.map((r) => ({ row: r, ...status(r) })).filter((x) => x.changed);
  const hasErrors = pending.some((x) => x.error) || rows.some((r) => status(r).error);
  const toSave = pending.filter((x) => !x.error);

  async function saveChanges() {
    setSaving(true);
    let saved = 0;
    try {
      for (const item of toSave) {
        const draft = drafts[item.row.student.id] ?? { note: "", comment: "" };
        await save.mutateAsync({
          input: {
            studentId: item.row.student.id,
            subjectId: subject.id,
            term,
            value: isNote ? item.parsed.value : null,
            comment: draft.comment,
          },
          recordedBy,
        });
        saved++;
      }
      toast.success(saved > 1 ? `${saved} saisies enregistrées.` : "Saisie enregistrée.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const columns: Column<ReportRow>[] = [
    {
      key: "name",
      header: "Élève",
      sortValue: (r) => r.student.lastName,
      render: (r) => (
        <button
          type="button"
          className="text-left font-semibold text-brand-900 hover:text-brand-700 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          aria-haspopup="dialog"
          onClick={() => setSelectedStudentId(r.student.id)}
        >
          {r.student.lastName} {r.student.firstName}
        </button>
      ),
    },
    ...(isNote
      ? [
          {
            key: "note",
            header: "Note /20",
            className: "w-36",
            render: (r: ReportRow) => {
              const { error } = status(r);
              const draft = drafts[r.student.id] ?? { note: "", comment: "" };
              return (
                <div>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="input w-24"
                    aria-label={`Note de ${r.student.firstName} ${r.student.lastName}`}
                    aria-invalid={!!error}
                    disabled={!canWrite}
                    value={draft.note}
                    placeholder="0 – 20"
                    onChange={(e) => update(r.student.id, { note: e.target.value })}
                  />
                  {error && <p role="alert" className="mt-1 text-xs font-medium text-red-600">{error}</p>}
                </div>
              );
            },
          } satisfies Column<ReportRow>,
        ]
      : []),
    {
      key: "comment",
      header: isNote ? "Appréciation" : "Observation",
      render: (r) => (
        <input
          type="text"
          className="input min-w-[220px]"
          aria-label={`${isNote ? "Appréciation" : "Observation"} de ${r.student.firstName} ${r.student.lastName}`}
          disabled={!canWrite}
          maxLength={300}
          value={(drafts[r.student.id] ?? { comment: "" }).comment}
          onChange={(e) => update(r.student.id, { comment: e.target.value })}
        />
      ),
    },
  ];

  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(r) => r.student.id}
        columns={columns}
        searchText={(r) => `${r.student.lastName} ${r.student.firstName}`}
        searchPlaceholder="Rechercher un élève…"
        pageSize={30}
        defaultSortKey="name"
        emptyIcon={BookOpen}
        emptyTitle="Aucun élève actif"
        emptyDescription="Affectez des élèves à cette classe pour saisir leurs notes."
      />
      {selectedStudent && (
        <StudentGradeEntryModal
          key={`${selectedStudent.student.id}-${term}`}
          row={selectedStudent}
          report={report}
          term={term}
          canWrite={canWrite}
          recordedBy={recordedBy}
          onClose={() => setSelectedStudentId(null)}
        />
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-mist-500">
          {canWrite
            ? isNote
              ? "Une note vide n'est pas enregistrée. Les notes doivent être comprises entre 0 et 20."
              : "Observations pédagogiques : aucune note chiffrée pour ce niveau."
            : "Lecture seule : vous n'avez pas le droit de saisir des notes."}
        </p>
        {canWrite && (
          <button type="button" className="btn-primary" disabled={saving || hasErrors || toSave.length === 0} onClick={saveChanges}>
            {saving ? "Enregistrement…" : `Enregistrer${toSave.length ? ` (${toSave.length})` : ""}`}
          </button>
        )}
      </div>
    </>
  );
}

function StudentGradeEntryModal({
  row,
  report,
  term,
  canWrite,
  recordedBy,
  onClose,
}: {
  row: ReportRow;
  report: ClassReport;
  term: Term;
  canWrite: boolean;
  recordedBy: string | null;
  onClose: () => void;
}) {
  const save = useSaveGrade();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(report.subjects.map((item) => [item.id, draftFrom(row.grades[item.id])])),
  );

  const entries = report.subjects.map((item) => {
    const draft = drafts[item.id] ?? { note: "", comment: "" };
    const grade = row.grades[item.id];
    const parsed = item.evaluation === "note" ? parseNote(draft.note) : { value: null as number | null };
    const changed = (item.evaluation === "note" && parsed.value !== (grade?.value ?? null))
      || draft.comment.trim() !== (grade?.comment ?? "").trim();
    let error = item.evaluation === "note" ? parsed.error : undefined;
    if (!error && item.evaluation === "note" && changed && parsed.value === null) {
      error = "Note requise pour enregistrer";
    }
    return { item, draft, parsed, changed, error };
  });
  const pending = entries.filter((entry) => entry.changed);
  const hasErrors = entries.some((entry) => entry.error);

  function update(subjectId: string, patch: Partial<Draft>) {
    setDrafts((current) => ({
      ...current,
      [subjectId]: { ...(current[subjectId] ?? { note: "", comment: "" }), ...patch },
    }));
  }

  async function saveChanges() {
    setSaving(true);
    let saved = 0;
    try {
      for (const entry of pending) {
        if (entry.error) continue;
        await save.mutateAsync({
          input: {
            studentId: row.student.id,
            subjectId: entry.item.id,
            term,
            value: entry.item.evaluation === "note" ? entry.parsed.value : null,
            comment: entry.draft.comment,
          },
          recordedBy,
        });
        saved++;
      }
      toast.success(saved > 1 ? `${saved} matières enregistrées.` : "Saisie enregistrée.");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Notes de ${row.student.firstName} ${row.student.lastName}`}
      description={`${report.className} · ${TERM_LABELS[term]}`}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Fermer</button>
          {canWrite && (
            <button type="button" className="btn-primary" onClick={saveChanges} disabled={saving || hasErrors || pending.length === 0}>
              {saving ? "Enregistrement…" : `Enregistrer${pending.length ? ` (${pending.length})` : ""}`}
            </button>
          )}
        </>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="text-left">
              <th className="th">Matière</th>
              <th className="th text-right">Coef.</th>
              <th className="th">Note /20</th>
              <th className="th">Appréciation / observation</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(({ item, draft, error }) => (
              <tr key={item.id} className="border-t border-mist-100">
                <td className="td font-medium text-brand-900">{item.name}</td>
                <td className="td text-right">{item.coefficient}</td>
                <td className="td">
                  {item.evaluation === "note" ? (
                    <div>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="input w-24"
                        aria-label={`Note sur 20 en ${item.name}`}
                        aria-invalid={!!error}
                        disabled={!canWrite || saving}
                        value={draft.note}
                        placeholder="0 – 20"
                        onChange={(event) => update(item.id, { note: event.target.value })}
                      />
                      {error && <p role="alert" className="mt-1 text-xs font-medium text-red-600">{error}</p>}
                    </div>
                  ) : (
                    <span className="text-mist-500">Observation</span>
                  )}
                </td>
                <td className="td">
                  <input
                    type="text"
                    className="input min-w-[220px]"
                    aria-label={`${item.evaluation === "note" ? "Appréciation" : "Observation"} en ${item.name}`}
                    disabled={!canWrite || saving}
                    maxLength={300}
                    value={draft.comment}
                    onChange={(event) => update(item.id, { comment: event.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

// ---------- Classement ----------

function RankingTab({ report, isLoading, term }: { report: ClassReport | undefined; isLoading: boolean; term: Term }) {
  const toast = useToast();
  const sorted = useMemo(() => {
    if (!report) return [];
    return [...report.rows].sort((a, b) => (a.rank ?? 9999) - (b.rank ?? 9999) || a.student.lastName.localeCompare(b.student.lastName, "fr"));
  }, [report]);

  if (!report || isLoading) return <p className="text-sm text-mist-500">Chargement du classement…</p>;

  const isNote = report.evaluation === "note";
  const filled = (r: ReportRow) => report.subjects.filter((s) => r.grades[s.id]).length;

  const columns: Column<ReportRow>[] = isNote
    ? [
        { key: "rank", header: "Rang", sortValue: (r) => r.rank ?? 9999, render: (r) => <span className="font-bold text-brand-900">{r.rank ? `${r.rank}${r.rank === 1 ? "er" : "e"}` : "—"}</span> },
        { key: "name", header: "Élève", sortValue: (r) => r.student.lastName, render: (r) => <span className="font-semibold">{r.student.lastName} {r.student.firstName}</span> },
        { key: "average", header: "Moyenne /20", sortValue: (r) => r.average ?? -1, render: (r) => <span className="font-semibold">{noteText(r.average)}</span> },
        { key: "filled", header: "Matières saisies", render: (r) => `${filled(r)} / ${report.subjects.length}` },
      ]
    : [
        { key: "name", header: "Élève", sortValue: (r) => r.student.lastName, render: (r) => <span className="font-semibold">{r.student.lastName} {r.student.firstName}</span> },
        { key: "filled", header: "Observations saisies", render: (r) => `${filled(r)} / ${report.subjects.length}` },
      ];

  function exportExcel() {
    downloadXlsx(
      `classement-${report!.className}-T${term}.xlsx`,
      "Classement",
      sorted,
      [
        ...(isNote ? [{ header: "Rang", value: (r: ReportRow) => r.rank ?? "" }, { header: "Moyenne /20", value: (r: ReportRow) => r.average ?? "" }] : []),
        { header: "Élève", value: (r: ReportRow) => `${r.student.lastName} ${r.student.firstName}` },
        ...report!.subjects.map((s) => ({
          header: s.name,
          value: (r: ReportRow) => r.grades[s.id]?.value ?? r.grades[s.id]?.comment ?? "",
        })),
      ],
    );
  }

  function printReport() {
    const head = `<tr>${isNote ? "<th>Rang</th>" : ""}<th>Élève</th>${report!.subjects.map((s) => `<th>${escapeHtml(s.name)}</th>`).join("")}${isNote ? '<th class="num">Moyenne /20</th>' : ""}</tr>`;
    const body = sorted
      .map(
        (r) =>
          `<tr>${isNote ? `<td>${r.rank ?? "—"}</td>` : ""}<td>${escapeHtml(r.student.lastName)} ${escapeHtml(r.student.firstName)}</td>${report!.subjects
            .map((s) => {
              const g = r.grades[s.id];
              return `<td>${g?.value !== null && g?.value !== undefined ? noteText(g.value) : escapeHtml(g?.comment ?? "—")}</td>`;
            })
            .join("")}${isNote ? `<td class="num total">${noteText(r.average)}</td>` : ""}</tr>`,
      )
      .join("");
    const html = `
      <h1>Relevé de classe · ${escapeHtml(report!.className)}</h1>
      <p class="muted">${escapeHtml(TERM_LABELS[term])} · Année scolaire ${escapeHtml(SCHOOL_YEAR)} · ${sorted.length} élève(s)</p>
      <table><thead>${head}</thead><tbody>${body}</tbody></table>`;
    try {
      printDocument(`Relevé ${report!.className} T${term}`, html);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      {!isNote && (
        <p className="mb-4 rounded-xl bg-sun-50 p-4 text-sm text-brand-900">
          Cette classe est évaluée par observations : il n'y a ni moyenne ni classement.
        </p>
      )}
      <div className="mb-4 flex flex-wrap justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={exportExcel} disabled={sorted.length === 0}>
          <Download className="size-4" /> Exporter Excel
        </button>
        <button type="button" className="btn-secondary" onClick={printReport} disabled={sorted.length === 0}>
          <Printer className="size-4" /> Imprimer
        </button>
      </div>
      <DataTable
        rows={sorted}
        rowKey={(r) => r.student.id}
        columns={columns}
        searchText={(r) => `${r.student.lastName} ${r.student.firstName}`}
        searchPlaceholder="Rechercher un élève…"
        defaultSortKey={isNote ? "rank" : "name"}
        emptyIcon={BookOpen}
        emptyTitle="Aucun élève actif"
      />
    </>
  );
}

// ---------- Matières ----------

function SubjectsTab() {
  const { role } = useAuth();
  const toast = useToast();
  const subjects = useSubjects();
  const grades = useGrades();
  const teachers = useTeachers();
  const remove = useDeleteSubject();

  const [form, setForm] = useState<null | { item?: Subject }>(null);
  const [toDelete, setToDelete] = useState<Subject | null>(null);

  const canWrite = can(role, "subjects.write");
  const teachingStaff = useMemo(() => (teachers.data ?? []).filter((t) => t.type === "enseignant"), [teachers.data]);
  const teacherById = useMemo(() => Object.fromEntries((teachers.data ?? []).map((t) => [t.id, t])), [teachers.data]);
  const gradeCount = useMemo(() => {
    const map: Record<string, number> = {};
    for (const g of grades.data ?? []) map[g.subjectId] = (map[g.subjectId] ?? 0) + 1;
    return map;
  }, [grades.data]);

  const columns: Column<Subject>[] = [
    { key: "name", header: "Matière", sortValue: (s) => s.name, render: (s) => <span className="font-semibold text-brand-900">{s.name}</span> },
    { key: "level", header: "Niveau", sortValue: (s) => levelLabel(s.level), render: (s) => <Badge tone="blue">{levelLabel(s.level)}</Badge> },
    {
      key: "mode",
      header: "Évaluation",
      render: (s) => <Badge tone={s.evaluation === "note" ? "green" : "amber"}>{s.evaluation === "note" ? "Notes /20" : "Observations"}</Badge>,
    },
    { key: "coef", header: "Coef.", sortValue: (s) => s.coefficient, render: (s) => (s.evaluation === "note" ? s.coefficient.toLocaleString("fr-FR") : "—") },
    {
      key: "teacher",
      header: "Enseignant(e)",
      sortValue: (s) => teacherById[s.teacherId ?? ""]?.lastName ?? "zzz",
      render: (s) =>
        s.teacherId && teacherById[s.teacherId] ? `${teacherById[s.teacherId]!.firstName} ${teacherById[s.teacherId]!.lastName}` : <span className="text-mist-500">Non assigné(e)</span>,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (s) =>
        canWrite && (
          <div className="flex justify-end gap-1">
            <button type="button" className="rounded-lg p-2 text-mist-600 hover:bg-mist-100" aria-label={`Modifier ${s.name}`} title="Modifier" onClick={() => setForm({ item: s })}>
              <Pencil className="size-4" />
            </button>
            <button type="button" className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Supprimer ${s.name}`} title="Supprimer" onClick={() => setToDelete(s)}>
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
      toast.success(`${toDelete.name} a été supprimée.`);
      setToDelete(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const deleting = toDelete ? gradeCount[toDelete.id] ?? 0 : 0;

  return (
    <>
      <div className="mb-4 flex justify-end">
        {canWrite && (
          <button type="button" className="btn-primary" onClick={() => setForm({})}>
            <Plus className="size-4" /> Nouvelle matière
          </button>
        )}
      </div>
      <DataTable
        rows={subjects.data ?? []}
        rowKey={(s) => s.id}
        columns={columns}
        searchText={(s) => `${s.name} ${levelLabel(s.level)} ${teacherById[s.teacherId ?? ""]?.lastName ?? ""}`}
        searchPlaceholder="Rechercher une matière…"
        isLoading={subjects.isLoading}
        defaultSortKey="level"
        emptyIcon={BookOpen}
        emptyTitle="Aucune matière"
        emptyDescription="Créez les matières pour commencer la saisie des notes."
      />

      {form && (
        <SubjectFormModal
          item={form.item}
          teachers={teachingStaff}
          hasGrades={form.item ? (gradeCount[form.item.id] ?? 0) > 0 : false}
          onClose={() => setForm(null)}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        pending={remove.isPending}
        title="Supprimer la matière ?"
        confirmLabel="Supprimer"
        message={
          <>
            La matière <strong>{toDelete?.name}</strong> sera supprimée définitivement.
            {deleting > 0 ? (
              <>
                {" "}
                Ses <strong>{deleting} note(s) ou observation(s)</strong> seront supprimées avec elle.
              </>
            ) : null}{" "}
            Cette action est irréversible.
          </>
        }
      />
    </>
  );
}
