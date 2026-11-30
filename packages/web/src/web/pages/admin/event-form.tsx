import { useForm } from "react-hook-form";
import { z } from "zod";
import { Modal } from "@/components/ui/modal";
import { Field } from "@/components/ui/misc";
import { errorMessage, useToast } from "@/components/ui/toast";
import { useSaveEvent } from "@/queries/school";
import { zodResolve } from "@/lib/form";
import type { EventInput } from "@/lib/data";
import type { EventCategory, SchoolEvent } from "@/lib/types";

export const EVENT_CATEGORIES: EventCategory[] = ["Fête scolaire", "Journée culturelle", "Activité sportive", "Sortie pédagogique", "Cérémonie & réunion"];

const schema = z.object({
  title: z.string().trim().min(3, "Titre requis (3 caractères minimum)").max(120),
  date: z.string().min(1, "Date requise").regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  time: z.string().trim().regex(/^\d{2}h\d{2}$/, "Format attendu : 17h00"),
  category: z.string().min(1, "Choisissez une catégorie"),
  location: z.string().trim().min(2, "Lieu requis").max(120),
  description: z.string().trim().max(500, "500 caractères maximum"),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  item?: SchoolEvent;
  onClose: () => void;
}

/** Création et modification d'un événement à venir. Montée uniquement quand la modale est ouverte. */
export function EventFormModal({ item, onClose }: Props) {
  const save = useSaveEvent(item?.id);
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolve(schema),
    defaultValues: {
      title: item?.title ?? "",
      date: item?.date ?? "",
      time: item?.time ?? "08h00",
      category: item?.category ?? EVENT_CATEGORIES[0],
      location: item?.location ?? "",
      description: item?.description ?? "",
    },
  });

  async function onSubmit(v: FormValues) {
    const input: EventInput = { ...v, category: v.category as EventCategory };
    try {
      await save.mutateAsync(input);
      toast.success(item ? "Événement mis à jour." : "Événement ajouté au calendrier.");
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
      <button type="submit" form="event-form" className="btn-primary" disabled={isSubmitting}>
        {isSubmitting ? "Enregistrement…" : item ? "Enregistrer" : "Publier l'événement"}
      </button>
    </>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={item ? `Modifier ${item.title}` : "Nouvel événement"}
      description="Visible sur le calendrier public et dans l'espace parent. Les champs marqués d'un * sont obligatoires."
      footer={footer}
    >
      <form id="event-form" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Titre *" htmlFor="title" error={errors.title?.message}>
            <input id="title" className="input" placeholder="ex. Fête de Noël" aria-invalid={!!errors.title} {...register("title")} />
          </Field>
        </div>
        <Field label="Date *" htmlFor="date" error={errors.date?.message}>
          <input id="date" type="date" className="input" aria-invalid={!!errors.date} {...register("date")} />
        </Field>
        <Field label="Heure *" htmlFor="time" error={errors.time?.message} hint="Format 17h00">
          <input id="time" className="input" placeholder="08h00" aria-invalid={!!errors.time} {...register("time")} />
        </Field>
        <Field label="Catégorie *" htmlFor="category" error={errors.category?.message}>
          <select id="category" className="input" {...register("category")}>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Lieu *" htmlFor="location" error={errors.location?.message}>
          <input id="location" className="input" placeholder="ex. Cour de l'école" aria-invalid={!!errors.location} {...register("location")} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description" htmlFor="description" error={errors.description?.message}>
            <textarea id="description" rows={3} className="input" placeholder="Informations utiles pour les familles" {...register("description")} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
