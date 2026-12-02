import { useMemo, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Banknote, Download, FileDown, Pencil, Plus, Printer, Receipt, Wallet, AlertTriangle, Users, PiggyBank } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, Field, PageHeader, Skeleton, Spinner, StatCard } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useCharges, useClasses, useDashboard, useFees, usePayments, useStudents, useUpdateFee } from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { formatAr, formatDate, percent, todayIso } from "@/lib/format";
import { levelLabel } from "@/lib/levels";
import { downloadXlsx } from "@/lib/exports";
import { printReceipt, printStudentsReport, printUnpaidReport } from "@/lib/print";
import { PaymentFormModal } from "./payment-form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolve } from "@/lib/form";
import type { ChargeStatus } from "@/lib/data";
import type { FeeStructure, LevelCode, Payment, PaymentMethod } from "@/lib/types";

export default function AdminEcolagePage() {
  return (
    <RouteGuard area="admin" permission="fees.read">
      <AdminLayout title="Écolage">
        <EcolageView />
      </AdminLayout>
    </RouteGuard>
  );
}

type Tab = "grille" | "paiements" | "impayes" | "rapports";
const TABS: { id: Tab; label: string; icon: typeof Wallet }[] = [
  { id: "grille", label: "Grille tarifaire", icon: Wallet },
  { id: "paiements", label: "Paiements", icon: Banknote },
  { id: "impayes", label: "Impayés", icon: AlertTriangle },
  { id: "rapports", label: "Rapports", icon: PiggyBank },
];

function EcolageView() {
  const { role } = useAuth();
  const [tab, setTab] = useState<Tab>("grille");
  const canPay = can(role, "payments.write");

  const [paying, setPaying] = useState(false);

  return (
    <>
      <PageHeader
        title="Écolage"
        description="Grille tarifaire, encaissements, impayés et rapports de l'année scolaire."
        actions={
          canPay && tab !== "grille" && tab !== "rapports" ? (
            <button type="button" className="btn-primary" onClick={() => setPaying(true)}>
              <Plus className="size-4" /> Enregistrer un paiement
            </button>
          ) : null
        }
      />

      <div role="tablist" aria-label="Sections écolage" className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-mist-100 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-white text-brand-900 shadow-sm" : "text-mist-600 hover:text-brand-900"}`}
          >
            <t.icon className="size-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === "grille" && <FeesTab />}
      {tab === "paiements" && <PaymentsTab />}
      {tab === "impayes" && <UnpaidTab />}
      {tab === "rapports" && <ReportsTab />}

      {paying && <PaymentsModalHost onClose={() => setPaying(false)} />}
    </>
  );
}

/** Données partagées par les onglets, chargées une seule fois. */
function useEcolageData() {
  const students = useStudents();
  const classes = useClasses();
  const charges = useCharges();
  const payments = usePayments();
  const isLoading = students.isLoading || classes.isLoading || charges.isLoading || payments.isLoading;
  const studentById = useMemo(() => Object.fromEntries((students.data ?? []).map((s) => [s.id, s])), [students.data]);
  const classById = useMemo(() => Object.fromEntries((classes.data ?? []).map((c) => [c.id, c])), [classes.data]);
  const chargeById = useMemo(() => Object.fromEntries((charges.data ?? []).map((c) => [c.id, c])), [charges.data]);
  const className = (studentId: string) => {
    const s = studentById[studentId];
    return s?.classId ? classById[s.classId]?.name ?? "—" : "Non affecté";
  };
  return { students, classes, charges, payments, isLoading, studentById, classById, chargeById, className };
}

function PaymentsModalHost({ onClose, initialStudentId, initialChargeId }: { onClose: () => void; initialStudentId?: string; initialChargeId?: string }) {
  const data = useEcolageData();
  if (data.isLoading) return null;
  return <PaymentFormModal students={data.students.data ?? []} charges={data.charges.data ?? []} classes={data.classes.data ?? []} initialStudentId={initialStudentId} initialChargeId={initialChargeId} onClose={onClose} />;
}

/* ---------- Grille tarifaire ---------- */

function FeesTab() {
  const { role } = useAuth();
  const fees = useFees();
  const canEdit = can(role, "fees.write");
  const [editing, setEditing] = useState<FeeStructure | null>(null);

  if (fees.isLoading) return <Skeleton className="h-72" />;
  return (
    <div className="space-y-4">
      <p className="text-sm text-mist-600">
        Une modification de la grille met à jour les échéances des élèves du niveau concerné. Les montants déjà payés sont conservés.
      </p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-left">
              <th className="th">Niveau</th>
              <th className="th">Cycle</th>
              <th className="th text-right">Frais d'inscription</th>
              <th className="th text-right">Mensualité (10 mois)</th>
              <th className="th text-right">Total annuel</th>
              {canEdit && <th className="th text-right">Action</th>}
            </tr>
          </thead>
          <tbody>
            {(fees.data ?? []).map((f) => (
              <tr key={f.level} className="border-t border-mist-100">
                <td className="td font-semibold text-brand-900">{levelLabel(f.level)}</td>
                <td className="td">{f.level === "JE" || f.level === "PS" || f.level === "MS" || f.level === "GS" ? "Maternelle" : "Élémentaire"}</td>
                <td className="td text-right">{formatAr(f.registrationFee)}</td>
                <td className="td text-right">{formatAr(f.monthlyFee)}</td>
                <td className="td text-right font-semibold">{formatAr(f.registrationFee + f.monthlyFee * 10)}</td>
                {canEdit && (
                  <td className="td text-right">
                    <button type="button" className="btn-ghost text-brand-700" onClick={() => setEditing(f)} aria-label={`Modifier les tarifs ${levelLabel(f.level)}`}>
                      <Pencil className="size-4" /> Modifier
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <FeeModal fee={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

const feeSchema = z.object({
  registrationFee: z.string().refine((v) => /^\d{1,7}$/.test(v.trim()), "Montant entier positif"),
  monthlyFee: z.string().refine((v) => /^\d{1,7}$/.test(v.trim()) && Number(v) > 0, "La mensualité doit être supérieure à 0"),
});
type FeeValues = z.infer<typeof feeSchema>;

function FeeModal({ fee, onClose }: { fee: FeeStructure; onClose: () => void }) {
  const update = useUpdateFee();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FeeValues>({
    resolver: zodResolve(feeSchema),
    defaultValues: { registrationFee: String(fee.registrationFee), monthlyFee: String(fee.monthlyFee) },
  });

  async function onSubmit(v: FeeValues) {
    try {
      await update.mutateAsync({ level: fee.level as LevelCode, patch: { registrationFee: Number(v.registrationFee), monthlyFee: Number(v.monthlyFee) } });
      toast.success(`Grille ${levelLabel(fee.level)} mise à jour.`);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Tarifs · ${levelLabel(fee.level)}`}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>Annuler</button>
          <button type="submit" form="fee-form" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting && <Spinner />} Enregistrer
          </button>
        </>
      }
    >
      <form id="fee-form" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5 sm:grid-cols-2">
        <Field label="Frais d'inscription (Ar) *" htmlFor="registrationFee" error={errors.registrationFee?.message}>
          <input id="registrationFee" inputMode="numeric" className="input" {...register("registrationFee")} />
        </Field>
        <Field label="Mensualité (Ar) *" htmlFor="monthlyFee" error={errors.monthlyFee?.message}>
          <input id="monthlyFee" inputMode="numeric" className="input" {...register("monthlyFee")} />
        </Field>
      </form>
    </Modal>
  );
}

/* ---------- Paiements ---------- */

function PaymentsTab() {
  const { role } = useAuth();
  const data = useEcolageData();
  const [methodFilter, setMethodFilter] = useState("");
  const canPay = can(role, "payments.write");
  const [paymentModal, setPaymentModal] = useState(false);

  const rows = useMemo(
    () => (data.payments.data ?? []).filter((p) => !methodFilter || p.method === methodFilter).sort((a, b) => b.paidAt.localeCompare(a.paidAt)),
    [data.payments.data, methodFilter],
  );
  const total = rows.reduce((s, p) => s + p.amount, 0);

  function printPayment(p: Payment) {
    const student = data.studentById[p.studentId];
    const charge = data.chargeById[p.chargeId];
    if (!student) return;
    printReceipt(p, student, charge, data.className(p.studentId), charge?.remaining ?? 0);
  }

  const columns: Column<Payment>[] = [
    { key: "receipt", header: "Reçu", sortValue: (p) => p.receiptNumber, render: (p) => <span className="font-mono text-xs font-semibold text-brand-900">{p.receiptNumber}</span> },
    {
      key: "student",
      header: "Élève",
      sortValue: (p) => `${data.studentById[p.studentId]?.lastName ?? ""}`,
      render: (p) => {
        const s = data.studentById[p.studentId];
        return s ? (
          <Link href={`/admin/eleves/${s.id}`} className="font-semibold text-brand-900 hover:underline">
            {s.lastName} {s.firstName}
          </Link>
        ) : (
          "—"
        );
      },
    },
    { key: "label", header: "Échéance", sortValue: (p) => data.chargeById[p.chargeId]?.label ?? "", render: (p) => data.chargeById[p.chargeId]?.label ?? "—" },
    { key: "amount", header: "Montant", sortValue: (p) => p.amount, className: "text-right", render: (p) => <span className="font-semibold">{formatAr(p.amount)}</span> },
    { key: "method", header: "Mode", sortValue: (p) => p.method, render: (p) => <Badge tone="blue">{p.method}</Badge> },
    { key: "paidAt", header: "Date", sortValue: (p) => p.paidAt, render: (p) => formatDate(p.paidAt) },
    {
      key: "actions",
      header: "Reçu",
      className: "text-right",
      render: (p) => (
        <button type="button" className="btn-ghost text-brand-700" onClick={() => printPayment(p)} aria-label={`Imprimer le reçu ${p.receiptNumber}`}>
          <Printer className="size-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-mist-600">
        <span>{rows.length} paiement(s) · total <strong className="text-brand-900">{formatAr(total)}</strong></span>
        {canPay && (
          <button type="button" className="btn-secondary" onClick={() => setPaymentModal(true)}>
            <Plus className="size-4" /> Nouveau paiement
          </button>
        )}
      </div>
      <DataTable
        rows={rows}
        rowKey={(p) => p.id}
        columns={columns}
        searchText={(p) => `${p.receiptNumber} ${data.studentById[p.studentId]?.lastName ?? ""} ${data.studentById[p.studentId]?.firstName ?? ""} ${p.method}`}
        searchPlaceholder="Rechercher un reçu, un élève…"
        isLoading={data.payments.isLoading || data.students.isLoading}
        defaultSortKey="paidAt"
        defaultSortDir="desc"
        emptyIcon={Receipt}
        emptyTitle="Aucun paiement"
        emptyDescription="Les encaissements apparaîtront ici."
        filters={
          <select className="input w-auto" aria-label="Filtrer par mode de paiement" value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
            <option value="">Tous les modes</option>
            {(["Espèces", "Mobile money", "Virement", "Chèque"] as PaymentMethod[]).map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        }
      />
      {paymentModal && <PaymentsModalHost onClose={() => setPaymentModal(false)} />}
    </div>
  );
}

/* ---------- Impayés ---------- */

function UnpaidTab() {
  const { role } = useAuth();
  const data = useEcolageData();
  const canPay = can(role, "payments.write");
  const [payingCharge, setPayingCharge] = useState<ChargeStatus | null>(null);
  const [status, setStatus] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const today = todayIso();

  const unpaid = useMemo(
    () => (data.charges.data ?? []).filter((c) => c.amountDue > 0 && c.remaining > 0),
    [data.charges.data],
  );
  const rows = useMemo(
    () =>
      unpaid.filter((c) => {
        if (status && c.status !== status) return false;
        if (classFilter) return data.studentById[c.studentId]?.classId === classFilter;
        return true;
      }),
    [unpaid, status, classFilter, data.studentById],
  );
  const total = rows.reduce((s, c) => s + c.remaining, 0);
  const studentsCount = new Set(rows.map((c) => c.studentId)).size;

  const exportRows = () => rows.map((c) => ({ c, s: data.studentById[c.studentId] }));

  const columns: Column<ChargeStatus>[] = [
    ...(canPay ? [{
      key: "actions",
      header: "Action",
      className: "text-right",
      render: (c: ChargeStatus) => (
        <button type="button" className="btn-primary px-3 py-1.5" onClick={() => setPayingCharge(c)} aria-label={`Payer ${c.label} pour ${data.studentById[c.studentId]?.firstName ?? "l'élève"}`}>
          <Banknote className="size-4" /> Payer
        </button>
      ),
    } satisfies Column<ChargeStatus>] : []),
    {
      key: "student",
      header: "Élève",
      sortValue: (c) => `${data.studentById[c.studentId]?.lastName ?? ""}`,
      render: (c) => {
        const s = data.studentById[c.studentId];
        return s ? (
          <Link href={`/admin/eleves/${s.id}`} className="font-semibold text-brand-900 hover:underline">
            {s.lastName} {s.firstName}
          </Link>
        ) : (
          "—"
        );
      },
    },
    { key: "class", header: "Classe", sortValue: (c) => data.className(c.studentId), render: (c) => data.className(c.studentId) },
    { key: "label", header: "Échéance", sortValue: (c) => c.label, render: (c) => c.label },
    {
      key: "dueDate",
      header: "Date limite",
      sortValue: (c) => c.dueDate,
      render: (c) => <span className={c.dueDate < today ? "font-semibold text-red-600" : ""}>{formatDate(c.dueDate)}{c.dueDate < today ? " · dépassée" : ""}</span>,
    },
    { key: "due", header: "Dû", sortValue: (c) => c.amountDue, className: "text-right", render: (c) => formatAr(c.amountDue) },
    { key: "remaining", header: "Reste", sortValue: (c) => c.remaining, className: "text-right", render: (c) => <span className="font-semibold text-red-600">{formatAr(c.remaining)}</span> },
    { key: "status", header: "Statut", sortValue: (c) => c.status, render: (c) => <Badge tone={c.status === "impayé" ? "red" : "amber"}>{c.status}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Reste à recouvrer" value={formatAr(total)} icon={AlertTriangle} tone="red" hint={`${rows.length} échéance(s)`} />
        <StatCard label="Élèves concernés" value={studentsCount} icon={Users} tone="sun" />
        <StatCard label="Taux de recouvrement" value={`${percent(sumPaid(data.charges.data ?? []), sumDue(data.charges.data ?? []))} %`} icon={PiggyBank} tone="green" />
      </div>
      <DataTable
        rows={rows}
        rowKey={(c) => c.id}
        columns={columns}
        searchText={(c) => `${data.studentById[c.studentId]?.lastName ?? ""} ${data.studentById[c.studentId]?.firstName ?? ""} ${c.label} ${data.studentById[c.studentId]?.matricule ?? ""}`}
        searchPlaceholder="Rechercher un élève…"
        isLoading={data.charges.isLoading || data.students.isLoading}
        defaultSortKey="dueDate"
        emptyIcon={Receipt}
        emptyTitle="Aucun impayé"
        emptyDescription="Toutes les échéances affichées sont soldées."
        filters={
          <>
            <select className="input w-auto" aria-label="Filtrer par statut" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Impayés et partiels</option>
              <option value="impayé">Impayés</option>
              <option value="partiel">Partiels</option>
            </select>
            <select className="input w-auto" aria-label="Filtrer par classe" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
              <option value="">Toutes les classes</option>
              {(data.classes.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </>
        }
        caption=""
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary"
          disabled={rows.length === 0}
          onClick={() =>
            printUnpaidReport(
              exportRows().map(({ c, s }) => ({ studentName: s ? `${s.lastName} ${s.firstName}` : "—", matricule: s?.matricule ?? "", label: c.label, dueDate: c.dueDate, remaining: c.remaining })),
            )
          }
        >
          <Printer className="size-4" /> Imprimer la liste
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={rows.length === 0}
          onClick={() =>
            downloadXlsx(`impayes-${todayIso()}.xlsx`, "Impayés", exportRows(), [
              { header: "Matricule", value: ({ s }) => s?.matricule ?? "" },
              { header: "Élève", value: ({ s }) => (s ? `${s.lastName} ${s.firstName}` : "") },
              { header: "Classe", value: ({ c }) => data.className(c.studentId) },
              { header: "Échéance", value: ({ c }) => c.label },
              { header: "Date limite", value: ({ c }) => c.dueDate },
              { header: "Dû (Ar)", value: ({ c }) => c.amountDue },
              { header: "Payé (Ar)", value: ({ c }) => c.paid },
              { header: "Reste (Ar)", value: ({ c }) => c.remaining },
              { header: "Statut", value: ({ c }) => c.status },
            ])
          }
        >
          <FileDown className="size-4" /> Exporter Excel
        </button>
      </div>
      {payingCharge && (
        <PaymentsModalHost
          initialStudentId={payingCharge.studentId}
          initialChargeId={payingCharge.id}
          onClose={() => setPayingCharge(null)}
        />
      )}
    </div>
  );
}

function sumPaid(list: ChargeStatus[]) {
  return list.reduce((s, c) => s + c.paid, 0);
}
function sumDue(list: ChargeStatus[]) {
  return list.reduce((s, c) => s + c.amountDue, 0);
}

/* ---------- Rapports ---------- */

function ReportsTab() {
  const data = useEcolageData();
  const dashboard = useDashboard();
  const charges = data.charges.data ?? [];
  const students = data.students.data ?? [];

  if (data.isLoading || dashboard.isLoading || !dashboard.data) return <Skeleton className="h-96" />;

  const due = sumDue(charges);
  const paid = sumPaid(charges);
  const exempt = students.filter((s) => s.status === "actif" && s.exempt).length;

  function printReport() {
    const rows = students
      .filter((s) => s.status === "actif")
      .map((s) => {
        const mine = charges.filter((c) => c.studentId === s.id);
        const d = mine.reduce((t, c) => t + c.amountDue, 0);
        const p = mine.reduce((t, c) => t + c.paid, 0);
        return { student: s, className: data.className(s.id), due: d, paid: p, balance: Math.max(0, d - p) };
      });
    printStudentsReport(rows);
  }

  function exportCharges() {
    downloadXlsx(`ecolage-${todayIso()}.xlsx`, "Écolage", charges.map((c) => ({ c, s: data.studentById[c.studentId] })), [
      { header: "Matricule", value: ({ s }) => s?.matricule ?? "" },
      { header: "Élève", value: ({ s }) => (s ? `${s.lastName} ${s.firstName}` : "") },
      { header: "Classe", value: ({ c }) => data.className(c.studentId) },
      { header: "Échéance", value: ({ c }) => c.label },
      { header: "Dû (Ar)", value: ({ c }) => c.amountDue },
      { header: "Payé (Ar)", value: ({ c }) => c.paid },
      { header: "Reste (Ar)", value: ({ c }) => c.remaining },
      { header: "Statut", value: ({ c }) => c.status },
    ]);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Encaissé (année)" value={formatAr(dashboard.data.revenueYear)} icon={Banknote} tone="green" />
        <StatCard label="Montant dû" value={formatAr(due)} icon={Wallet} tone="blue" hint={`Encaissé : ${formatAr(paid)}`} />
        <StatCard label="Taux de recouvrement" value={`${percent(paid, due)} %`} icon={PiggyBank} tone="sun" />
        <StatCard label="Élèves exonérés" value={exempt} icon={Users} tone="slate" />
      </div>

      <section className="card p-6">
        <h2 className="mb-4 font-bold text-brand-900">Encaissements par mois</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dashboard.data.monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${Math.round(Number(v) / 1000)} k`} />
              <Tooltip formatter={(value) => formatAr(Number(value))} />
              <Bar dataKey="amount" name="Encaissé" fill="#1d4f8f" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-bold text-brand-900">Exports</h2>
        <div className="flex flex-wrap gap-3">
          <ReportButton onClick={printReport} icon={<Printer className="size-4" />} label="Rapport élèves (PDF)" />
          <ReportButton onClick={exportCharges} icon={<Download className="size-4" />} label="Écolage complet (Excel)" />
        </div>
      </section>
    </div>
  );
}

function ReportButton({ onClick, icon, label }: { onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <button type="button" className="btn-secondary" onClick={onClick}>
      {icon} {label}
    </button>
  );
}
