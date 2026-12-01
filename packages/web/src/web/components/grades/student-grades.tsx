import { useState } from "react";
import { BookOpen, Printer } from "lucide-react";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { useStudentReport } from "@/queries/school";
import { formatNumber } from "@/lib/format";
import { TERMS, TERM_LABELS, type Term } from "@/lib/types";
import type { TermResult } from "@/lib/data";
import { printReportCard } from "@/lib/report-card";

/** Bulletin de l'élève : une matière par ligne, pour le trimestre choisi. Lecture seule. */
export function StudentGrades({ studentId }: { studentId: string }) {
  const report = useStudentReport(studentId);
  const [term, setTerm] = useState<Term>(1);

  if (report.isLoading) return <Skeleton className="h-72" />;
  if (!report.data) {
    return (
      <div className="card">
        <EmptyState icon={BookOpen} title="Notes indisponibles" description="Le dossier scolaire de cet élève est introuvable." />
      </div>
    );
  }

  const current: TermResult | undefined = report.data.terms.find((t) => t.term === term);
  const noSubjects = !current || current.subjects.length === 0;
  const isObservation = current?.subjects.some((r) => r.subject.evaluation === "observation") ?? false;

  return (
    <section className="card p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-brand-900">{isObservation ? "Observations et évaluations" : "Notes et moyenne"}</h2>
          <p className="text-xs text-mist-500">Classe {report.data.className}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" className="flex gap-1 rounded-xl bg-mist-100 p-1">
          {TERMS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={term === t}
              onClick={() => setTerm(t)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${term === t ? "bg-white text-brand-900 shadow-sm" : "text-mist-600 hover:text-brand-900"}`}
            >
              T{t}
            </button>
          ))}
        </div>
        {TERMS.map((t) => (
          <button
            key={t}
            type="button"
            className="btn-secondary"
            onClick={() => printReportCard(report.data!, t)}
            aria-label={`Générer le bulletin du ${TERM_LABELS[t]}`}
          >
            <Printer className="size-4" /> Bulletin T{t}
          </button>
        ))}
        </div>
      </div>

      {noSubjects ? (
        <p className="text-sm text-mist-500">Aucune matière pour cette classe.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left">
                  <th className="th">Matière</th>
                  <th className="th text-right">{isObservation ? "Évaluation" : "Note /20"}</th>
                  <th className="th text-right">Coef.</th>
                  <th className="th">Appréciation</th>
                  <th className="th">Enseignant</th>
                </tr>
              </thead>
              <tbody>
                {current!.subjects.map(({ subject, grade, teacherName }) => (
                  <tr key={subject.id} className="border-t border-mist-100">
                    <td className="td font-medium text-brand-900">{subject.name}</td>
                    <td className="td text-right font-semibold">
                      {grade === null ? (
                        <span className="font-normal text-mist-400">—</span>
                      ) : subject.evaluation === "note" && grade.value !== null ? (
                        `${formatNumber(grade.value)} / 20`
                      ) : (
                        <Badge tone="blue">Observation</Badge>
                      )}
                    </td>
                    <td className="td text-right">{subject.evaluation === "note" ? subject.coefficient : "—"}</td>
                    <td className="td text-mist-700">{grade?.comment || <span className="text-mist-400">—</span>}</td>
                    <td className="td text-mist-600">{teacherName ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-wrap gap-6 border-t border-mist-200 pt-4 text-sm">
            {current!.average !== null && (
              <span>Moyenne générale : <strong className="text-brand-900">{formatNumber(current!.average)} / 20</strong></span>
            )}
            {current!.rank !== null ? (
              <span>Rang : <strong className="text-brand-900">{current!.rank} / {current!.classSize}</strong></span>
            ) : (
              <span className="text-mist-500">Rang non disponible pour ce trimestre.</span>
            )}
            <span className="text-mist-500">{TERM_LABELS[term]}</span>
          </div>
        </>
      )}
    </section>
  );
}
