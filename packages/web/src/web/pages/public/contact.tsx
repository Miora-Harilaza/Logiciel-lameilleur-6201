import { useForm } from "react-hook-form";
import { z } from "zod";
import { Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { PageBanner } from "@/components/public/section";
import { Field } from "@/components/ui/misc";
import { useToast, errorMessage } from "@/components/ui/toast";
import { useSendContact } from "@/queries/school";
import { SCHOOL_INFO } from "@/lib/levels";
import { EMAIL_RE, PHONE_RE, zodResolve } from "@/lib/form";

const schema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(80),
  email: z.string().trim().regex(EMAIL_RE, "Adresse email invalide"),
  phone: z.string().trim().refine((v) => v === "" || PHONE_RE.test(v), "Numéro de téléphone invalide"),
  subject: z.string().trim().min(3, "Objet requis").max(120),
  message: z.string().trim().min(10, "Votre message doit contenir au moins 10 caractères").max(2000),
});

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = { name: "", email: "", phone: "", subject: "", message: "" };

export function ContactPage() {
  const send = useSendContact();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolve(schema), defaultValues: EMPTY });

  async function onSubmit(values: FormValues) {
    try {
      await send.mutateAsync(values);
      reset(EMPTY);
      toast.success("Merci ! Votre message a bien été envoyé.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Contact"
        title="Une question ? Écrivez-nous."
        description="Nous répondons aux familles et aux futurs parents dans les meilleurs délais."
        image="/images/recreation.jpg"
      />
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="card space-y-5 p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-brand-900">Nos coordonnées</h2>
            <ul className="space-y-4 text-sm text-mist-700">
              <li className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-brand-600" /> {SCHOOL_INFO.address}</li>
              <li className="flex gap-3"><Phone className="mt-0.5 size-5 shrink-0 text-brand-600" /> <a className="hover:text-brand-700" href={`tel:${SCHOOL_INFO.phone.replace(/\s/g, "")}`}>{SCHOOL_INFO.phone}</a></li>
              <li className="flex gap-3"><Mail className="mt-0.5 size-5 shrink-0 text-brand-600" /> <a className="hover:text-brand-700" href={`mailto:${SCHOOL_INFO.email}`}>{SCHOOL_INFO.email}</a></li>
              <li className="flex gap-3"><Clock className="mt-0.5 size-5 shrink-0 text-brand-600" /> {SCHOOL_INFO.hours}</li>
            </ul>
          </div>
          <iframe
            title="Plan d'accès à LE MEILLEUR"
            src={`https://www.google.com/maps?q=${encodeURIComponent(SCHOOL_INFO.address)}&output=embed`}
            className="h-72 w-full rounded-2xl border border-mist-200 shadow-card"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="card space-y-5 p-6 sm:p-8" aria-label="Formulaire de contact">
          <h2 className="text-xl font-extrabold text-brand-900">Envoyer un message</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nom *" htmlFor="name" error={errors.name?.message}>
              <input id="name" className="input" aria-invalid={!!errors.name} {...register("name")} />
            </Field>
            <Field label="Téléphone" htmlFor="phone" error={errors.phone?.message}>
              <input id="phone" type="tel" className="input" aria-invalid={!!errors.phone} {...register("phone")} />
            </Field>
          </div>
          <Field label="Email *" htmlFor="email" error={errors.email?.message}>
            <input id="email" type="email" className="input" aria-invalid={!!errors.email} {...register("email")} />
          </Field>
          <Field label="Objet *" htmlFor="subject" error={errors.subject?.message}>
            <input id="subject" className="input" aria-invalid={!!errors.subject} {...register("subject")} />
          </Field>
          <Field label="Message *" htmlFor="message" error={errors.message?.message}>
            <textarea id="message" rows={6} className="input" aria-invalid={!!errors.message} {...register("message")} />
          </Field>
          <button type="submit" className="btn-primary w-full py-3" disabled={send.isPending}>
            <Send className="size-4" /> {send.isPending ? "Envoi en cours…" : "Envoyer le message"}
          </button>
        </form>
      </section>
    </PublicLayout>
  );
}
