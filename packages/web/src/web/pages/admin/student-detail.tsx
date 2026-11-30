import { useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Pencil, Printer, Phone, Mail, MapPin, HeartPulse, Receipt, FileSearch } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { Avatar, Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { useAttendance, useClasses, useStudent, useStudentAccount, useStudents } from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { ageFrom, formatAr, formatDate, initials } from "@/lib/format";
import { levelLabel } from "@/lib/levels";
import { printReceipt, printStudentCard } from "@/lib/print";
import { StudentFormModal } from "./student-form";
import { StudentGrades } from "@/components/grades/student-grades";
import type { ChargeStatus } from "@/lib/data";

export default function StudentDetailPage() {
  return (
    <RouteGuard area="admin" permission="students.read">
      <AdminLayout title="Fiche élève">
        <StudentDetailView />
      </AdminLayout>
    </RouteGuard>
  );
}

const STATUS_TONE: Record<ChargeStatus["status"], "green" | "amber" | "red" | "sun"> = {
  payé: "green",
  partiel: "amber",
  impayé: "red",
  exonéré: "sun",
};

function StudentDetailView() {
  const { id = "" } = useParams<{ id: string }>();
  const { role } = useAuth();
  const student = useStudent(id);
  const account = useStudentAccount(id);
  const classes = useClasses();
  const attendance = useAttendance();
  const allStudents = useStudents();
  const [editing, setEditing] = useState(false);

  if (student.isLoading) {
    return <div className="space-y-6"><Skeleton className="h-32" /><Skeleton className="h-96" /></div>;
  }
  const s = student.data;
  if (!s) {
    return (
      <div className="card mx-auto max-w-lg">
        <EmptyState icon={FileSearch} title="Élève introuvable" description="Cette fiche n'existe pas ou a été supprimée." action={<Link href="/admin/eleves" className="btn-primary">Retour à la liste</Link>} />
      </div>
    );
  }

  const cls = classes.data?.find((c) => c.id === s.classId);
  const charges = account.data ?? null;
  const records = (attendance.data ?? []).filter((a) => a.studentId === s.id);
  const present = records.filter((r) => r.status === "present").length;
  const late = records.filter((r) => r.status === "retard").length;
  const absent = records.filter((r) => r.status === "absent").length;
  const chargeById: Record<string, ChargeStatus> = Object.fromEntries((charges?.charges ?? []).map((c) => [c.id, c]));
  const canWrite = can(role, "students.write");
  const canFees = can(role, "fees.read");

  function printCard() {
    printStudentCard(s!, cls);
  }

  function printPaymentReceipt(paymentId: string) {
    const payment = charges?.payments.find((p) => p.id === paymentId);
    if (!payment || !s) return;
    const charge = chargeById[payment.chargeId];
    // Le statut de l'échéance tient déjà compte de tous les paiements : son reste est le solde après ce reçu.
    const remainingAfter = charge?.remaining ?? 0;
    printReceipt(payment, s, charge, cls?.name, remainingAfter);
  }

  return (
    <div className="space-y-6">
      <Link href="/admin/eleves" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline">
        <ArrowLeft className="size-4" /> Retour aux élèves
      </Link>

      <section className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <Avatar initials={initials(s.firstName, s.lastName)} color={s.photoColor} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold text-brand-900">{s.firstName} {s.lastName}</h1>
            <Badge tone={s.status === "actif" ? "green" : "slate"}>{s.status}</Badge>
            {s.exempt && <Badge tone="sun">Exonéré</Badge>}
          </div>
          <p className="mt-1 text-sm text-mist-500">
            Matricule {s.matricule} · {ageFrom(s.birthDate)} ans · {cls ? `${cls.name} (${levelLabel(cls.level)})` : "Non affecté"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={printCard}><Printer className="size-4" /> Imprimer la fiche</button>
          {canWrite && <button type="button" className="btn-primary" onClick={() => setEditing(true)}><Pencil className="size-4" /> Modifier</button>}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card space-y-4 p-6">
          <h2 className="font-bold text-brand-900">Informations</h2>
          <dl className="space-y-3 text-sm">
            <Row label="Date de naissance" value={formatDate(s.birthDate)} />
            <Row label="Sexe" value={s.gender === "F" ? "Féminin" : "Masculin"} />
            <Row label="Inscrit le" value={formatDate(s.enrolledAt)} />
            <Row label="Année scolaire" value={s.schoolYear} />
            <Row label="Réduction" value={`${s.reductionPercent} %`} />
          </dl>
          <div className="flex gap-2 border-t border-mist-200 pt-4 text-sm text-mist-600"><MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" />{s.address}</div>
          <div className="flex gap-2 text-sm text-mist-600">
            <HeartPulse className="mt-0.5 size-4 shrink-0 text-red-500" />
            <span>{s.medicalNotes || "Aucune information médicale particulière."}</span>
          </div>
        </section>

        <section className="card space-y-4 p-6 lg:col-span-2">
          <h2 className="font-bold text-brand-900">Parents et contacts d'urgence</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {s.parents.map((p) => (
              <div key={p.id} className="rounded-xl border border-mist-200 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-600">{p.relation}</p>
                <p className="mt-1 font-semibold text-brand-900">{p.name}</p>
                {p.profession && <p className="text-xs text-mist-500">{p.profession}</p>}
                <p className="mt-2 flex items-center gap-2 text-sm text-mist-700"><Phone className="size-3.5" />{p.phone}</p>
                {p.email && <p className="flex items-center gap-2 text-sm text-mist-700"><Mail className="size-3.5" />{p.email}</p>}
              </div>
            ))}
            {s.emergencyContacts.map((c) => (
              <div key={c.name} className="rounded-xl bg-sun-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Urgence · {c.relation}</p>
                <p className="mt-1 font-semibold text-brand-900">{c.name}</p>
                <p className="mt-2 flex items-center gap-2 text-sm text-mist-700"><Phone className="size-3.5" />{c.phone}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {can(role, "grades.read") && <StudentGrades studentId={s.id} />}

      <section className="card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-brand-900">Écolage</h2>
          {account.data && (
            <div className="flex flex-wrap gap-4 text-sm">
              <span>Dû : <strong>{formatAr(account.data.due)}</strong></span>
              <span>Payé : <strong className="text-green-700">{formatAr(account.data.paid)}</strong></span>
              <span>Solde : <strong className={account.data.balance > 0 ? "text-red-600" : "text-brand-900"}>{formatAr(account.data.balance)}</strong></span>
            </div>
          )}
        </div>
        {!canFees ? (
          <p className="text-sm text-mist-500">Accès à l'écolage réservé au service comptabilité.</p>
        ) : account.isLoading || !charges ? (
          <Skeleton className="h-40" />
        ) : charges.charges.length === 0 ? (
          <EmptyState icon={Receipt} title="Aucune échéance" description="Les échéances apparaîtront après l'inscription." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left">
                  <th className="th">Échéance</th>
                  <th className="th">Date limite</th>
                  <th className="th text-right">Montant dû</th>
                  <th className="th text-right">Payé</th>
                  <th className="th text-right">Reste</th>
                  <th className="th">Statut</th>
                </tr>
              </thead>
              <tbody>
                {charges.charges.map((c) => (
                  <tr key={c.id} className="border-t border-mist-100">
                    <td className="td font-medium text-brand-900">{c.label}</td>
                    <td className="td">{formatDate(c.dueDate)}</td>
                    <td className="td text-right">{formatAr(c.amountDue)}</td>
                    <td className="td text-right">{formatAr(c.paid)}</td>
                    <td className="td text-right font-semibold">{formatAr(c.remaining)}</td>
                    <td className="td"><Badge tone={STATUS_TONE[c.status]}>{c.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {charges && charges.payments.length > 0 && (
          <div className="mt-8">
            <h3 className="mb-3 text-sm font-bold text-brand-900">Paiements</h3>
            <ul className="divide-y divide-mist-200">
              {charges.payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-brand-900">{formatAr(p.amount)} · {p.method}</p>
                    <p className="text-xs text-mist-500">Reçu {p.receiptNumber} · {formatDate(p.paidAt)} · {p.cashier}</p>
                  </div>
                  {canFees && (
                    <button type="button" className="btn-ghost text-brand-700" onClick={() => printPaymentReceipt(p.id)}>
                      <Printer className="size-4" /> Reçu
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-bold text-brand-900">Présences</h2>
        {records.length === 0 ? (
          <p className="text-sm text-mist-500">Aucun pointage enregistré.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-4">
            <Stat label="Présences" value={present} tone="text-green-700" />
            <Stat label="Retards" value={late} tone="text-amber-700" />
            <Stat label="Absences" value={absent} tone="text-red-600" />
            <Stat label="Taux de présence" value={`${records.length ? Math.round((present / records.length) * 100) : 0} %`} tone="text-brand-900" />
          </div>
        )}
      </section>

      {editing && (
        <StudentFormModal
          student={s}
          classes={classes.data ?? []}
          counts={Object.fromEntries(
            (classes.data ?? []).map((c) => [c.id, (allStudents.data ?? []).filter((x) => x.status === "actif" && x.classId === c.id).length]),
          )}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-mist-500">{label}</dt>
      <dd className="text-right font-medium text-brand-900">{value}</dd>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number | string; tone: string }) {
  return (
    <div className="rounded-xl bg-mist-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${tone}`}>{value}</p>
    </div>
  );
}

