import { SCHOOL_INFO } from "./levels";
import { printDocument, escapeHtml } from "./print";
import { formatNumber } from "./format";
import { TERM_LABELS, type Term } from "./types";
import type { StudentReport, TermResult } from "./data";

/** Mention selon la moyenne générale (échelle sur 20). Hypothèse : seuils usuels des écoles francophones. */
export function mentionFor(average: number | null): string {
  if (average === null) return "—";
  if (average >= 16) return "Félicitations";
  if (average >= 14) return "Encouragements";
  if (average >= 10) return "Passable";
  return "Insuffisant";
}

/** Nom de fichier proposé à l'impression ou à l'enregistrement PDF. */
export function reportFileName(report: StudentReport, term: Term): string {
  const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `bulletin-T${term}-${slug(report.student.lastName)}-${slug(report.student.firstName)}-${report.student.matricule}`;
}

/** Ouvre la fenêtre d'impression du bulletin d'un élève pour un trimestre. */
export function printReportCard(report: StudentReport, term: Term) {
  const result: TermResult | undefined = report.terms.find((t) => t.term === term);
  if (!result) throw new Error("Trimestre introuvable pour cet élève.");
  const { student, className } = report;
  const isObservation = result.subjects.some((r) => r.subject.evaluation === "observation");
  const schoolYear = student.schoolYear || SCHOOL_INFO.schoolYear;

  const rows = result.subjects
    .map(({ subject, grade, teacherName }) => {
      const note =
        grade === null
          ? "—"
          : subject.evaluation === "note" && grade.value !== null
            ? `${formatNumber(grade.value)} / 20`
            : "Observation";
      const coef = subject.evaluation === "note" ? String(subject.coefficient) : "—";
      return `<tr>
        <td>${escapeHtml(subject.name)}</td>
        <td class="num">${escapeHtml(note)}</td>
        <td class="num">${escapeHtml(coef)}</td>
        <td>${escapeHtml(grade?.comment || "—")}</td>
        <td>${escapeHtml(teacherName ?? "—")}</td>
      </tr>`;
    })
    .join("");

  const body = `
    <div class="head">
      <div>
        <h1>${escapeHtml(SCHOOL_INFO.name)}</h1>
        <div class="muted">${escapeHtml(SCHOOL_INFO.address)}<br>${escapeHtml(SCHOOL_INFO.phone)} · ${escapeHtml(SCHOOL_INFO.email)}</div>
      </div>
      <div style="text-align:right">
        <strong>${isObservation ? "Bulletin d'observations" : "Bulletin de notes"}</strong>
        <div class="muted">${escapeHtml(TERM_LABELS[term])} · Année scolaire ${escapeHtml(schoolYear)}</div>
      </div>
    </div>

    <table>
      <tr><th>Élève</th><td><strong>${escapeHtml(student.lastName)} ${escapeHtml(student.firstName)}</strong></td><th>Matricule</th><td>${escapeHtml(student.matricule)}</td></tr>
      <tr><th>Né(e) le</th><td>${escapeHtml(formatDateSafe(student.birthDate))}</td><th>Classe</th><td>${escapeHtml(className)}</td></tr>
    </table>

    <h2>${isObservation ? "Observations et évaluations" : "Notes par matière"}</h2>
    ${
      result.subjects.length === 0
        ? `<p class="muted">Aucune matière pour cette classe.</p>`
        : `<table>
            <thead><tr><th>Matière</th><th class="num">${isObservation ? "Évaluation" : "Note /20"}</th><th class="num">Coef.</th><th>Appréciation</th><th>Enseignant</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>`
    }

    <div class="box">
      <table style="margin-top:0">
        <tr>
          <th>Moyenne générale</th><td class="total">${result.average === null ? "—" : `${formatNumber(result.average)} / 20`}</td>
          <th>Rang</th><td>${result.rank === null ? "—" : `${result.rank} / ${result.classSize}`}</td>
          <th>Mention</th><td class="total">${escapeHtml(isObservation ? "—" : mentionFor(result.average))}</td>
        </tr>
      </table>
    </div>

    <div class="sign">
      <span class="muted">Signature des parents<br><br><br>……………………………</span>
      <span class="muted">Le directeur : ${escapeHtml(SCHOOL_INFO.director)}<br><br><br>……………………………</span>
    </div>
    <p class="muted" style="margin-top:32px;font-size:11px">Cachet de l'établissement</p>`;

  printDocument(reportFileName(report, term), body);
}

function formatDateSafe(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}
