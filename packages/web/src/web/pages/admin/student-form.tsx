import { useForm } from "react-hook-form";
import { z } from "zod";
import { Modal } from "@/components/ui/modal";
import { Field } from "@/components/ui/misc";
import { useToast, errorMessage } from "@/components/ui/toast";
import { useSaveStudent } from "@/queries/school";
import type { SchoolClass, Student, Gender, Parent } from "@/lib/types";
import type { StudentInput } from "@/lib/data";
import { EMAIL_RE, PHONE_RE, zodResolve } from "@/lib/form";
import { levelLabel } from "@/lib/levels";

const PHOTO_COLORS = ["#1d4f8f", "#f59e0b", "#0ea5e9", "#16a34a", "#db2777", "#7c3aed", "#ea580c"];
const RELATIONS = ["Père", "Mère", "Tuteur", "Tutrice", "Autre"] as const;

const schema = z.object({
  firstName: z.string().trim().min(2, "Prénom requis (2 caractères minimum)").max(60),
  lastName: z.string().trim().min(2, "Nom requis (2 caractères minimum)").max(60),
  gender: z.enum(["F", "M"], { message: "Choisissez un sexe" }),
  birthDate: z
    .string()
    .min(1, "Date de naissance requise")
    .refine((v) => !Number.isNaN(Date.parse(v)) && v <= new Date().toISOString().slice(0, 10), "Date de naissance invalide"),
  classId: z.string(),
  address: z.string().trim().min(5, "Adresse requise"),
  medicalNotes: z.string().trim().max(500, "500 caractères maximum"),
  reductionPercent: z.string().refine((v) => /^\d{1,3}$/.test(v.trim()) && Number(v) <= 100, "Entre 0 et 100"),
  exempt: z.boolean(),
  parentName: z.string().trim().min(3, "Nom du parent requis").max(80),
  parentRelation: z.enum(RELATIONS, { message: "Lien requis" }),
  parentPhone: z.string().trim().regex(PHONE_RE, "Numéro invalide"),
  parentEmail: z.string().trim().refine((v) => v === "" || EMAIL_RE.test(v), "Adresse email invalide"),
  parentProfession: z.string().trim().max(80),
  emName: z.string().trim().min(2, "Nom requis"),
  emRelation: z.string().trim().min(2, "Lien requis"),
  emPhone: z.string().trim().regex(PHONE_RE, "Numéro invalide"),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  student?: Student;
  classes: SchoolClass[];
  /** Effectif actif par classe, pour refuser un dépassement de capacité. */
  counts: Record<string, number>;
  onClose: () => void;
  onSaved?: (student: Student) => void;
}

/** Fiche élève (création et modification). Montée uniquement quand la modale est ouverte. */
export function StudentFormModal({ student, classes, counts, onClose, onSaved }: Props) {
  const save = useSaveStudent(student?.id);
  const toast = useToast();
  const parent: Partial<Parent> = student?.parents[0] ?? {};
  const contact = student?.emergencyContacts[0] ?? { name: "", relation: "", phone: "" };

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolve(schema),
    defaultValues: {
      firstName: student?.firstName ?? "",
      lastName: student?.lastName ?? "",
      gender: (student?.gender as Gender) ?? "F",
      birthDate: student?.birthDate ?? "",
      classId: student?.classId ?? "",
      address: student?.address ?? "",
      medicalNotes: student?.medicalNotes ?? "",
      reductionPercent: String(student?.reductionPercent ?? 0),
      exempt: student?.exempt ?? false,
      parentName: parent.name ?? "",
      parentRelation: (parent.relation as (typeof RELATIONS)[number]) ?? "Mère",
      parentPhone: parent.phone ?? "",
      parentEmail: parent.email ?? "",
      parentProfession: parent.profession ?? "",
      emName: contact.name,
      emRelation: contact.relation,
      emPhone: contact.phone,
    },
  });

  async function onSubmit(v: FormValues) {
    if (v.classId && v.classId !== (student?.classId ?? "")) {
      const cls = classes.find((c) => c.id === v.classId);
      if (cls && (counts[cls.id] ?? 0) >= cls.capacity) {
        setError("classId", { message: `La classe ${cls.name} est complète (${cls.capacity} places).` });
        return;
      }
    }
    const input: StudentInput = {
      firstName: v.firstName,
      lastName: v.lastName,
      gender: v.gender,
      birthDate: v.birthDate,
      classId: v.classId || null,
      address: v.address,
      medicalNotes: v.medicalNotes,
      reductionPercent: Number(v.reductionPercent),
      exempt: v.exempt,
      parents: [{ name: v.parentName, relation: v.parentRelation, phone: v.parentPhone, email: v.parentEmail, profession: v.parentProfession }],
      emergencyContacts: [{ name: v.emName, relation: v.emRelation, phone: v.emPhone }],
      photoColor: student?.photoColor ?? PHOTO_COLORS[Math.floor(Math.random() * PHOTO_COLORS.length)] ?? PHOTO_COLORS[0]!,
    };
    try {
      const saved = await save.mutateAsync(input);
      toast.success(student ? "Fiche élève mise à jour." : "Élève ajouté à la base.");
      onSaved?.(saved);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const footer = (
    <>
      <button type="button" className="btn-secondary" onClick={onClose}>Annuler</button>
      <button type="submit" form="student-form" className="btn-primary" disabled={isSubmitting}>
        {isSubmitting ? "Enregistrement…" : student ? "Enregistrer" : "Créer l'élève"}
      </button>
    </>
  );

  return (
    <Modal open onClose={onClose} title={student ? `Modifier ${student.firstName} ${student.lastName}` : "Nouvel élève"} description="Les champs marqués d'un * sont obligatoires." size="xl" footer={footer}>
      <form id="student-form" noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <section className="grid gap-5 sm:grid-cols-2">
          <h3 className="sm:col-span-2 text-sm font-bold uppercase tracking-wider text-brand-600">Identité et scolarité</h3>
          <Field label="Prénom *" htmlFor="firstName" error={errors.firstName?.message}>
            <input id="firstName" className="input" aria-invalid={!!errors.firstName} {...register("firstName")} />
          </Field>
          <Field label="Nom *" htmlFor="lastName" error={errors.lastName?.message}>
            <input id="lastName" className="input" aria-invalid={!!errors.lastName} {...register("lastName")} />
          </Field>
          <Field label="Sexe *" htmlFor="gender" error={errors.gender?.message}>
            <select id="gender" className="input" {...register("gender")}>
              <option value="F">Féminin</option>
              <option value="M">Masculin</option>
            </select>
          </Field>
          <Field label="Date de naissance *" htmlFor="birthDate" error={errors.birthDate?.message}>
            <input id="birthDate" type="date" className="input" aria-invalid={!!errors.birthDate} {...register("birthDate")} />
          </Field>
          <Field label="Classe" htmlFor="classId" error={errors.classId?.message} hint="Laisser vide pour une affectation ultérieure.">
            <select id="classId" className="input" {...register("classId")}>
              <option value="">Non affecté</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {levelLabel(c.level)} ({counts[c.id] ?? 0}/{c.capacity})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Adresse *" htmlFor="address" error={errors.address?.message}>
            <input id="address" className="input" aria-invalid={!!errors.address} {...register("address")} />
          </Field>
        </section>

        <section className="grid gap-5 sm:grid-cols-2">
          <h3 className="sm:col-span-2 text-sm font-bold uppercase tracking-wider text-brand-600">Frais de scolarité</h3>
          <Field label="Réduction (%)" htmlFor="reductionPercent" error={errors.reductionPercent?.message} hint="Appliquée sur les mensualités.">
            <input id="reductionPercent" type="number" min={0} max={100} className="input" aria-invalid={!!errors.reductionPercent} {...register("reductionPercent")} />
          </Field>
          <label className="flex items-start gap-3 rounded-xl border border-mist-200 p-4">
            <input type="checkbox" className="mt-1 size-4 accent-brand-700" {...register("exempt")} />
            <span>
              <span className="block text-sm font-semibold text-brand-900">Élève exonéré</span>
              <span className="block text-xs text-mist-500">Aucune mensualité ni frais d'inscription ne sont dus.</span>
            </span>
          </label>
        </section>

        <section className="grid gap-5 sm:grid-cols-2">
          <h3 className="sm:col-span-2 text-sm font-bold uppercase tracking-wider text-brand-600">Parent ou responsable</h3>
          <Field label="Nom complet *" htmlFor="parentName" error={errors.parentName?.message}>
            <input id="parentName" className="input" aria-invalid={!!errors.parentName} {...register("parentName")} />
          </Field>
          <Field label="Lien *" htmlFor="parentRelation" error={errors.parentRelation?.message}>
            <select id="parentRelation" className="input" {...register("parentRelation")}>
              {RELATIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
          <Field label="Téléphone *" htmlFor="parentPhone" error={errors.parentPhone?.message}>
            <input id="parentPhone" type="tel" className="input" aria-invalid={!!errors.parentPhone} {...register("parentPhone")} />
          </Field>
          <Field label="Email" htmlFor="parentEmail" error={errors.parentEmail?.message}>
            <input id="parentEmail" type="email" className="input" aria-invalid={!!errors.parentEmail} {...register("parentEmail")} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Profession" htmlFor="parentProfession" error={errors.parentProfession?.message}>
              <input id="parentProfession" className="input" {...register("parentProfession")} />
            </Field>
          </div>
        </section>

        <section className="grid gap-5 sm:grid-cols-3">
          <h3 className="sm:col-span-3 text-sm font-bold uppercase tracking-wider text-brand-600">Contact d'urgence</h3>
          <Field label="Nom *" htmlFor="emName" error={errors.emName?.message}>
            <input id="emName" className="input" aria-invalid={!!errors.emName} {...register("emName")} />
          </Field>
          <Field label="Lien *" htmlFor="emRelation" error={errors.emRelation?.message}>
            <input id="emRelation" className="input" aria-invalid={!!errors.emRelation} {...register("emRelation")} />
          </Field>
          <Field label="Téléphone *" htmlFor="emPhone" error={errors.emPhone?.message}>
            <input id="emPhone" type="tel" className="input" aria-invalid={!!errors.emPhone} {...register("emPhone")} />
          </Field>
          <div className="sm:col-span-3">
            <Field label="Informations médicales" htmlFor="medicalNotes" error={errors.medicalNotes?.message} hint="Allergies, traitements, précautions à connaître.">
              <textarea id="medicalNotes" rows={3} className="input" {...register("medicalNotes")} />
            </Field>
          </div>
        </section>
      </form>
    </Modal>
  );
}
