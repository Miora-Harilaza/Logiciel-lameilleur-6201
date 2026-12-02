import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Printer, CheckCircle2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Field, Spinner } from "@/components/ui/misc";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useRecordPayment } from "@/queries/school";
import { zodResolve } from "@/lib/form";
import { formatAr, todayIso } from "@/lib/format";
import { printReceipt } from "@/lib/print";
import type { ChargeStatus } from "@/lib/data";
import type { Payment, PaymentMethod, Student, SchoolClass } from "@/lib/types";

const METHODS: PaymentMethod[] = ["Espèces", "Mobile money", "Virement", "Chèque"];

const schema = z.object({
  studentId: z.string().min(1, "Choisissez un élève"),
  chargeId: z.string().min(1, "Choisissez une échéance"),
  amount: z.string().refine((v) => /^\d+$/.test(v.trim()) && Number(v) > 0, "Montant entier supérieur à 0"),
  method: z.enum(METHODS, { message: "Choisissez un mode de paiement" }),
  paidAt: z.string().min(1, "Date requise").refine((v) => v <= todayIso(), "La date ne peut pas être dans le futur"),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  students: Student[];
  charges: ChargeStatus[];
  classes: SchoolClass[];
  /** Élève présélectionné (ex. depuis sa fiche). */
  initialStudentId?: string;
  /** Échéance présélectionnée (ex. depuis la liste des impayés). */
  initialChargeId?: string;
  onClose: () => void;
}

/** Encaissement d'un versement sur une échéance. Le montant ne peut pas dépasser le reste à payer. */
export function PaymentFormModal({ students, charges, classes, initialStudentId, initialChargeId, onClose }: Props) {
  const record = useRecordPayment();
  const toast = useToast();
  const [saved, setSaved] = useState<{ payment: Payment; charge: ChargeStatus; student: Student; className: string; remainingAfter: number } | null>(null);

  // Seuls les élèves ayant une échéance ouverte sont proposés.
  const openStudents = useMemo(() => {
    const ids = new Set(charges.filter((c) => c.remaining > 0).map((c) => c.studentId));
    return students.filter((s) => ids.has(s.id)).sort((a, b) => a.lastName.localeCompare(b.lastName));
  }, [students, charges]);

  const firstStudent = initialStudentId && openStudents.some((s) => s.id === initialStudentId) ? initialStudentId : openStudents[0]?.id ?? "";
  const firstCharge = initialChargeId
    ? charges.find((c) => c.id === initialChargeId && c.studentId === firstStudent && c.remaining > 0)
    : undefined;

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolve(schema),
    defaultValues: {
      studentId: firstStudent,
      chargeId: firstCharge?.id ?? "",
      amount: firstCharge ? String(firstCharge.remaining) : "",
      method: "Espèces",
      paidAt: todayIso(),
    },
  });

  const studentId = watch("studentId");
  const chargeId = watch("chargeId");
  const openCharges = charges.filter((c) => c.studentId === studentId && c.remaining > 0);
  const selected = charges.find((c) => c.id === chargeId);

  function pickStudent(id: string) {
    setValue("studentId", id, { shouldValidate: true });
    const first = charges.find((c) => c.studentId === id && c.remaining > 0);
    setValue("chargeId", first?.id ?? "");
    setValue("amount", first ? String(first.remaining) : "");
  }

  function pickCharge(id: string) {
    setValue("chargeId", id, { shouldValidate: true });
    const c = charges.find((x) => x.id === id);
    setValue("amount", c ? String(c.remaining) : "");
  }

  async function onSubmit(v: FormValues) {
    const charge = charges.find((c) => c.id === v.chargeId);
    if (!charge) return setError("chargeId", { message: "Échéance introuvable" });
    const amount = Number(v.amount);
    if (amount > charge.remaining) {
      return setError("amount", { message: `Le montant dépasse le reste à payer (${formatAr(charge.remaining)}).` });
    }
    try {
      const payment = await record.mutateAsync({ studentId: v.studentId, chargeId: v.chargeId, amount, method: v.method, paidAt: v.paidAt });
      const student = students.find((s) => s.id === v.studentId);
      const cls = classes.find((c) => c.id === student?.classId);
      if (student) setSaved({ payment, charge, student, className: cls?.name ?? "", remainingAfter: charge.remaining - amount });
      toast.success(`Paiement ${payment.receiptNumber} enregistré.`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  if (saved) {
    return (
      <Modal
        open
        onClose={onClose}
        title="Paiement enregistré"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={onClose}>Fermer</button>
            <button type="button" className="btn-primary" onClick={() => printReceipt(saved.payment, saved.student, saved.charge, saved.className, saved.remainingAfter)}>
              <Printer className="size-4" /> Imprimer le reçu
            </button>
          </>
        }
      >
        <div className="flex items-start gap-4">
          <CheckCircle2 className="mt-1 size-8 shrink-0 text-green-600" />
          <div className="text-sm text-mist-700">
            <p className="font-semibold text-brand-900">Reçu {saved.payment.receiptNumber}</p>
            <p>{formatAr(saved.payment.amount)} reçus de {saved.student.firstName} {saved.student.lastName} pour « {saved.charge.label} ».</p>
            <p className="mt-2">Reste à payer : <strong>{formatAr(saved.remainingAfter)}</strong></p>
          </div>
        </div>
      </Modal>
    );
  }

  const footer = (
    <>
      <button type="button" className="btn-secondary" onClick={onClose} disabled={isSubmitting}>Annuler</button>
      <button type="submit" form="payment-form" className="btn-primary" disabled={isSubmitting || openStudents.length === 0}>
        {isSubmitting && <Spinner />} Enregistrer le paiement
      </button>
    </>
  );

  return (
    <Modal open onClose={onClose} title="Enregistrer un paiement" description="Le montant ne peut pas dépasser le reste à payer de l'échéance." footer={footer}>
      {openStudents.length === 0 ? (
        <p className="text-sm text-mist-600">Toutes les échéances sont soldées : aucun paiement à enregistrer.</p>
      ) : (
        <form id="payment-form" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Élève *" htmlFor="studentId" error={errors.studentId?.message}>
              <select id="studentId" className="input" {...register("studentId", { onChange: (e) => pickStudent(e.target.value) })}>
                {openStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.lastName} {s.firstName} ({s.matricule})
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Échéance *" htmlFor="chargeId" error={errors.chargeId?.message} hint={selected ? `Reste à payer : ${formatAr(selected.remaining)}` : undefined}>
              <select id="chargeId" className="input" {...register("chargeId", { onChange: (e) => pickCharge(e.target.value) })}>
                {openCharges.length === 0 && <option value="">Aucune échéance ouverte</option>}
                {openCharges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} · reste {formatAr(c.remaining)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Montant (Ar) *" htmlFor="amount" error={errors.amount?.message}>
            <input id="amount" inputMode="numeric" className="input" aria-invalid={!!errors.amount} {...register("amount")} />
          </Field>
          <Field label="Mode de paiement *" htmlFor="method" error={errors.method?.message}>
            <select id="method" className="input" {...register("method")}>
              {METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field label="Date du paiement *" htmlFor="paidAt" error={errors.paidAt?.message}>
            <input id="paidAt" type="date" max={todayIso()} className="input" {...register("paidAt")} />
          </Field>
        </form>
      )}
    </Modal>
  );
}
