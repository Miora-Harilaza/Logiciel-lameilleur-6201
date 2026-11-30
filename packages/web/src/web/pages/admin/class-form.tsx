import { useForm } from "react-hook-form";
import { z } from "zod";
import { Modal } from "@/components/ui/modal";
import { Field } from "@/components/ui/misc";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useSaveClass } from "@/queries/school";
import { zodResolve } from "@/lib/form";
import { LEVEL_OPTIONS } from "@/lib/levels";
import type { ClassInput } from "@/lib/data";
import type { SchoolClass, Teacher } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(2, "Nom requis (2 caractères minimum)").max(40),
  level: z.string().min(1, "Choisissez un niveau"),
  teacherId: z.string(),
  capacity: z
    .string()
    .refine((v) => /^\d{1,3}$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= 60, "Capacité entre 1 et 60"),
  room: z.string().trim().max(40),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  item?: SchoolClass;
  teachers: Teacher[];
  /** Nombre d'élèves actifs déjà affectés (la capacité ne peut pas descendre en dessous). */
  activeCount: number;
  onClose: () => void;
}

/** Création et modification d'une classe. Montée uniquement quand la modale est ouverte. */
export function ClassFormModal({ item, teachers, activeCount, onClose }: Props) {
  const save = useSaveClass(item?.id);
  const toast = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolve(schema),
    defaultValues: {
      name: item?.name ?? "",
      level: item?.level ?? "PS",
      teacherId: item?.teacherId ?? "",
      capacity: String(item?.capacity ?? 25),
      room: item?.room ?? "",
    },
  });

  async function onSubmit(v: FormValues) {
    const capacity = Number(v.capacity);
    if (capacity < activeCount) {
      setError("capacity", { message: `La capacité ne peut pas être inférieure à l'effectif actuel (${activeCount} élèves).` });
      return;
    }
    const input: ClassInput = {
      name: v.name,
      level: v.level as ClassInput["level"],
      teacherId: v.teacherId || null,
      capacity,
      room: v.room,
    };
    try {
      await save.mutateAsync(input);
      toast.success(item ? "Classe mise à jour." : "Classe créée.");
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
      <button type="submit" form="class-form" className="btn-primary" disabled={isSubmitting}>
        {isSubmitting ? "Enregistrement…" : item ? "Enregistrer" : "Créer la classe"}
      </button>
    </>
  );

  return (
    <Modal open onClose={onClose} title={item ? `Modifier ${item.name}` : "Nouvelle classe"} description="Les champs marqués d'un * sont obligatoires." footer={footer}>
      <form id="class-form" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5 sm:grid-cols-2">
        <Field label="Nom de la classe *" htmlFor="name" error={errors.name?.message}>
          <input id="name" className="input" placeholder="ex. Moyenne section B" aria-invalid={!!errors.name} {...register("name")} />
        </Field>
        <Field label="Niveau *" htmlFor="level" error={errors.level?.message}>
          <select id="level" className="input" {...register("level")}>
            {LEVEL_OPTIONS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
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
        <Field label="Capacité maximale *" htmlFor="capacity" error={errors.capacity?.message} hint={`Effectif actuel : ${activeCount} élève(s)`}>
          <input id="capacity" type="number" inputMode="numeric" min={1} max={60} className="input" aria-invalid={!!errors.capacity} {...register("capacity")} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Salle" htmlFor="room" error={errors.room?.message}>
            <input id="room" className="input" placeholder="ex. Salle 3, rez-de-chaussée" {...register("room")} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
