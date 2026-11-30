import { SCHOOL_INFO, levelLabel } from "./levels";
import { formatAr, formatDate } from "./format";
import type { Payment, Student, SchoolClass, Charge } from "./types";

const STYLE = `
  * { box-sizing: border-box; }
  body { font-family: "Plus Jakarta Sans", Arial, sans-serif; color: #0f2a4a; margin: 32px; font-size: 13px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 24px 0 8px; }
  .muted { color: #64748b; }
  .head { display: flex; justify-content: space-between; border-bottom: 2px solid #0f2a4a; padding-bottom: 12px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #eef4fb; font-weight: 700; }
  td.num, th.num { text-align: right; }
  .total { font-weight: 800; }
  .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin-top: 16px; }
  .sign { margin-top: 48px; display: flex; justify-content: space-between; }
  @media print { body { margin: 12mm; } }
`;

/** Ouvre une fenêtre d'impression contenant le document HTML fourni. */
export function printDocument(title: string, body: string) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) {
    throw new Error("Impossible d'ouvrir la fenêtre d'impression. Autorisez les pop-ups pour ce site.");
  }
  win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

function header(docTitle: string, subtitle: string) {
  return `<div class="head"><div><h1>${SCHOOL_INFO.name}</h1><div class="muted">${escapeHtml(SCHOOL_INFO.address)}<br>${escapeHtml(SCHOOL_INFO.phone)} · ${escapeHtml(SCHOOL_INFO.email)}</div></div><div style="text-align:right"><strong>${escapeHtml(docTitle)}</strong><div class="muted">${escapeHtml(subtitle)}</div></div></div>`;
}

export function printReceipt(payment: Payment, student: Student, charge: Charge | undefined, className: string | undefined, remainingAfter: number) {
  const body = `
    ${header("Reçu de paiement", `N° ${payment.receiptNumber}`)}
    <p>Reçu de <strong>${escapeHtml(student.firstName)} ${escapeHtml(student.lastName)}</strong> (matricule ${escapeHtml(student.matricule)})${className ? `, classe ${escapeHtml(className)}` : ""}.</p>
    <table>
      <tr><th>Date</th><td>${formatDate(payment.paidAt)}</td></tr>
      <tr><th>Motif</th><td>${escapeHtml(charge?.label ?? "Versement")}</td></tr>
      <tr><th>Mode de paiement</th><td>${escapeHtml(payment.method)}</td></tr>
      <tr><th>Encaissé par</th><td>${escapeHtml(payment.cashier)}</td></tr>
      <tr><th>Montant reçu</th><td class="total">${formatAr(payment.amount)}</td></tr>
      <tr><th>Reste à payer après ce versement</th><td>${formatAr(remainingAfter)}</td></tr>
    </table>
    <div class="sign"><span class="muted">Cachet de l'école</span><span class="muted">Signature du caissier</span></div>`;
  printDocument(`Reçu ${payment.receiptNumber}`, body);
}

export function printStudentsReport(rows: { student: Student; className: string; due: number; paid: number; balance: number }[]) {
  const total = rows.reduce((s, r) => s + r.paid, 0);
  const body = `
    ${header("Liste des élèves", `Année scolaire ${SCHOOL_INFO.schoolYear} · ${rows.length} élève(s)`)}
    <table>
      <thead><tr><th>Matricule</th><th>Nom</th><th>Sexe</th><th>Naissance</th><th>Classe</th><th>Statut</th><th class="num">Dû</th><th class="num">Payé</th><th class="num">Solde</th></tr></thead>
      <tbody>
        ${rows
          .map(
            ({ student: s, className, due, paid, balance }) => `<tr>
            <td>${escapeHtml(s.matricule)}</td>
            <td>${escapeHtml(s.lastName)} ${escapeHtml(s.firstName)}</td>
            <td>${s.gender}</td>
            <td>${formatDate(s.birthDate)}</td>
            <td>${escapeHtml(className || "—")}</td>
            <td>${s.status}</td>
            <td class="num">${formatAr(due)}</td>
            <td class="num">${formatAr(paid)}</td>
            <td class="num">${formatAr(balance)}</td>
          </tr>`,
          )
          .join("")}
      </tbody>
    </table>
    <p class="total">Total encaissé : ${formatAr(total)}</p>`;
  printDocument("Liste des élèves", body);
}

export function printStudentCard(student: Student, cls: SchoolClass | undefined) {
  const body = `
    ${header("Fiche élève", student.matricule)}
    <h2>${escapeHtml(student.firstName)} ${escapeHtml(student.lastName)}</h2>
    <table>
      <tr><th>Naissance</th><td>${formatDate(student.birthDate)}</td><th>Sexe</th><td>${student.gender === "F" ? "Féminin" : "Masculin"}</td></tr>
      <tr><th>Classe</th><td>${escapeHtml(cls ? `${cls.name} (${levelLabel(cls.level)})` : "Non affecté")}</td><th>Inscrit le</th><td>${formatDate(student.enrolledAt)}</td></tr>
      <tr><th>Adresse</th><td colspan="3">${escapeHtml(student.address)}</td></tr>
      <tr><th>Informations médicales</th><td colspan="3">${escapeHtml(student.medicalNotes || "Aucune")}</td></tr>
    </table>
    <h2>Parents / responsables</h2>
    <table>
      <thead><tr><th>Nom</th><th>Lien</th><th>Téléphone</th><th>Email</th></tr></thead>
      <tbody>${student.parents.map((p) => `<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.relation)}</td><td>${escapeHtml(p.phone)}</td><td>${escapeHtml(p.email)}</td></tr>`).join("")}</tbody>
    </table>
    <h2>Personnes à contacter en urgence</h2>
    <table>
      <thead><tr><th>Nom</th><th>Lien</th><th>Téléphone</th></tr></thead>
      <tbody>${student.emergencyContacts.map((c) => `<tr><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.relation)}</td><td>${escapeHtml(c.phone)}</td></tr>`).join("")}</tbody>
    </table>`;
  printDocument(`Fiche ${student.matricule}`, body);
}

export function printUnpaidReport(rows: { studentName: string; matricule: string; label: string; dueDate: string; remaining: number }[]) {
  const total = rows.reduce((s, r) => s + r.remaining, 0);
  const body = `
    ${header("Impayés", `Au ${formatDate(new Date().toISOString().slice(0, 10))}`)}
    <table>
      <thead><tr><th>Matricule</th><th>Élève</th><th>Échéance</th><th>Motif</th><th class="num">Reste dû</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td>${escapeHtml(r.matricule)}</td><td>${escapeHtml(r.studentName)}</td><td>${formatDate(r.dueDate)}</td><td>${escapeHtml(r.label)}</td><td class="num">${formatAr(r.remaining)}</td></tr>`).join("")}</tbody>
    </table>
    <p class="total">Total à recouvrer : ${formatAr(total)}</p>`;
  printDocument("Impayés", body);
}
