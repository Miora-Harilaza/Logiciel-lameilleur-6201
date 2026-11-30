import { useForm } from "react-hook-form";
import { z } from "zod";
import { Modal } from "@/components/ui/modal";
import { Field } from "@/components/ui/misc";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useCreateSubject, useUpdateSubject } from "@/queries/school";
import { zodResolve } from "@/lib/form";
import { LEVEL_OPTIONS } from "@/lib/levels";
import type { SubjectInput } from "@/lib/data";
import type { Subject, Teacher } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(2, "Nom requis (2 caractères minimum)").max(60),
  level: z.string().min(1, "Choisissez un niveau"),
  coefficient: z
    .string()
    .refine((v) => /^\d{1,2}([.,]\d{1,2})?$/.test(v.trim()) && Number(v.replace(",", ".")) > 0 && Number(v.replace(",", ".")) <= 10, "Coefficient entre 0,5 et 10"),
  teacherId: z.string(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  item?: Subject;
  teachers: Teacher[];
  /** Vrai si la matière a déjà des notes : le niveau ne peut plus changer. */
  hasGrades: boolean;
  onClose: () => void;
}

/** Création et modification d'une matière. Montée uniquement quand la modale est ouverte. */
export function SubjectFormModal({ item, teachers, hasGrades, onClose }: Props) {
  const create = useCreateSubject();
  const update = useUpdateSubject(item?.id ?? "");
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolve(schema),
    defaultValues: {
      name: item?.name ?? "",
      level: item?.level ?? "CP",
      coefficient: String(item?.coefficient ?? 1).replace(".", ","),
      teacherId: item?.teacherId ?? "",
    },
  });

  async function onSubmit(v: FormValues) {
    const input: SubjectInput = {
      name: v.name,
      level: v.level as SubjectInput["level"],
      coefficient: Number(v.coefficient.replace(",", ".")),
      teacherId: v.teacherId || null,
    };
    try {
      if (item) await update.mutateAsync(input);
      else await create.mutateAsync(input);
      toast.success(item ? "Matière mise à jour." : "Matière créée.");
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const footer = (
    <>
      <button type="button" className="btn-secondary" onClick={onClose}>
        Annuler
      </button>
      <button type="submit" form="subject-form" className="btn-primary" disabled={isSubmitting}>
        {isSubmitting ? "Enregistrement…" : item ? "Enregistrer" : "Créer la matière"}
      </button>
    </>
  );

  return (
    <Modal open onClose={onClose} title={item ? `Modifier ${item.name}` : "Nouvelle matière"} description="Les champs marqués d'un * sont obligatoires." footer={footer}>
      <form id="subject-form" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Nom de la matière *" htmlFor="name" error={errors.name?.message}>
            <input id="name" className="input" placeholder="ex. Histoire-géographie" aria-invalid={!!errors.name} {...register("name")} />
          </Field>
        </div>
        <Field label="Niveau *" htmlFor="level" error={errors.level?.message} hint={hasGrades ? "Niveau verrouillé : des notes sont déjà saisies." : undefined}>
          <select id="level" className="input" disabled={hasGrades} {...register("level")}>
            {LEVEL_OPTIONS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Coefficient *" htmlFor="coefficient" error={errors.coefficient?.message} hint="Poids de la matière dans la moyenne générale.">
          <input id="coefficient" inputMode="decimal" className="input" aria-invalid={!!errors.coefficient} {...register("coefficient")} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Enseignant(e)" htmlFor="teacherId" error={errors.teacherId?.message}>
            <select id="teacherId" className="input" {...register("teacherId")}>
              <option value="">Non assigné(e)</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.firstName} {t.lastName}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}
