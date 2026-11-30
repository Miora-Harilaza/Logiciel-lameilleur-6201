import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CheckCircle2, FileText, Wallet, ClipboardList } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { PageBanner } from "@/components/public/section";
import { Field, Skeleton } from "@/components/ui/misc";
import { useToast, errorMessage } from "@/components/ui/toast";
import { useCreateInscription, useFees } from "@/queries/school";
import { LEVELS, LEVEL_BY_CODE, LEVEL_OPTIONS } from "@/lib/levels";
import { formatAr } from "@/lib/format";
import { EMAIL_RE, PHONE_RE, zodResolve } from "@/lib/form";
import type { Inscription, LevelCode } from "@/lib/types";

const LEVEL_CODES = LEVELS.map((l) => l.code) as [LevelCode, ...LevelCode[]];

const schema = z.object({
  childFirstName: z.string().trim().min(2, "Prénom requis (2 caractères minimum)").max(60),
  childLastName: z.string().trim().min(2, "Nom requis (2 caractères minimum)").max(60),
  birthDate: z
    .string()
    .min(1, "Date de naissance requise")
    .refine((v) => !Number.isNaN(Date.parse(v)) && v <= new Date().toISOString().slice(0, 10), "Date de naissance invalide"),
  requestedLevel: z.enum(LEVEL_CODES, { message: "Choisissez un niveau" }),
  parentName: z.string().trim().min(3, "Nom du parent requis").max(80),
  parentPhone: z.string().trim().regex(PHONE_RE, "Numéro de téléphone invalide"),
  parentEmail: z.string().trim().regex(EMAIL_RE, "Adresse email invalide"),
  message: z.string().trim().max(600, "600 caractères maximum"),
});

type FormValues = z.infer<typeof schema>;

export function AdmissionsPage() {
  const search = useSearch();
  const presetLevel = new URLSearchParams(search).get("niveau") ?? "";
  const validPreset = LEVEL_CODES.includes(presetLevel as LevelCode) ? (presetLevel as LevelCode) : "CP";
  const fees = useFees();
  const create = useCreateInscription();
  const toast = useToast();
  const [done, setDone] = useState<Inscription | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolve(schema),
    defaultValues: {
      childFirstName: "",
      childLastName: "",
      birthDate: "",
      requestedLevel: validPreset,
      parentName: "",
      parentPhone: "",
      parentEmail: "",
      message: "",
    },
  });

  const level = watch("requestedLevel");
  const fee = fees.data?.find((f) => f.level === level);

  useEffect(() => {
    if (presetLevel && LEVEL_CODES.includes(presetLevel as LevelCode)) reset((v) => ({ ...v, requestedLevel: presetLevel as LevelCode }));
  }, [presetLevel, reset]);

  async function onSubmit(values: FormValues) {
    try {
      const inscription = await create.mutateAsync(values);
      setDone(inscription);
      toast.success("Votre demande a bien été envoyée.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Admissions"
        title="Inscrire votre enfant à LE MEILLEUR."
        description="Remplissez la demande en ligne. Notre secrétariat vous contacte pour finaliser le dossier et visiter l'école."
        image="/images/hero-classe.jpg"
      />
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_340px]">
        <div className="card p-6 sm:p-8">
          {done ? (
            <output className="block py-6 text-center">
              <CheckCircle2 className="mx-auto size-14 text-green-600" />
              <h2 className="mt-5 text-2xl font-extrabold text-brand-900">Demande reçue</h2>
              <p className="mx-auto mt-3 max-w-md text-mist-600">
                Votre référence est <strong className="text-brand-800">{done.reference}</strong>. Conservez-la pour toute question. Nous vous répondrons à {done.parentEmail}.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/classes" className="btn-secondary">Voir les classes</Link>
                <button type="button" className="btn-ghost" onClick={() => setDone(null)}>Faire une autre demande</button>
              </div>
            </output>
          ) : (
            <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-8">
              <fieldset className="space-y-5">
                <legend className="mb-1 flex items-center gap-2 text-lg font-bold text-brand-900"><ClipboardList className="size-5 text-brand-600" /> L'enfant</legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Prénom *" htmlFor="childFirstName" error={errors.childFirstName?.message}>
                    <input id="childFirstName" className="input" autoComplete="off" aria-invalid={!!errors.childFirstName} {...register("childFirstName")} />
                  </Field>
                  <Field label="Nom *" htmlFor="childLastName" error={errors.childLastName?.message}>
                    <input id="childLastName" className="input" autoComplete="off" aria-invalid={!!errors.childLastName} {...register("childLastName")} />
                  </Field>
                  <Field label="Date de naissance *" htmlFor="birthDate" error={errors.birthDate?.message}>
                    <input id="birthDate" type="date" className="input" aria-invalid={!!errors.birthDate} {...register("birthDate")} />
                  </Field>
                  <Field label="Niveau demandé *" htmlFor="requestedLevel" error={errors.requestedLevel?.message}>
                    <select id="requestedLevel" className="input" {...register("requestedLevel")}>
                      {LEVEL_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label} ({o.value})</option>
                      ))}
                    </select>
                  </Field>
                </div>
              </fieldset>

              <fieldset className="space-y-5">
                <legend className="mb-1 text-lg font-bold text-brand-900">Le parent ou responsable</legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Nom complet *" htmlFor="parentName" error={errors.parentName?.message}>
                    <input id="parentName" className="input" aria-invalid={!!errors.parentName} {...register("parentName")} />
                  </Field>
                  <Field label="Téléphone *" htmlFor="parentPhone" error={errors.parentPhone?.message} hint="Ex. +261 34 00 000 00">
                    <input id="parentPhone" type="tel" className="input" aria-invalid={!!errors.parentPhone} {...register("parentPhone")} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Email *" htmlFor="parentEmail" error={errors.parentEmail?.message}>
                      <input id="parentEmail" type="email" className="input" aria-invalid={!!errors.parentEmail} {...register("parentEmail")} />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Message (facultatif)" htmlFor="message" error={errors.message?.message} hint="Précisez une disponibilité ou une question.">
                      <textarea id="message" rows={4} className="input" aria-invalid={!!errors.message} {...register("message")} />
                    </Field>
                  </div>
                </div>
              </fieldset>

              <div className="flex flex-col-reverse gap-3 border-t border-mist-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-mist-500">Les champs marqués d'un * sont obligatoires.</p>
                <button type="submit" className="btn-accent px-7 py-3" disabled={create.isPending}>
                  {create.isPending ? "Envoi en cours…" : "Envoyer ma demande"}
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="space-y-6">
          <div className="card p-6">
            <h3 className="flex items-center gap-2 font-bold text-brand-900"><FileText className="size-5 text-brand-600" /> Pièces à fournir</h3>
            <p className="mt-2 text-sm text-mist-600">Le dossier complet sera demandé après la pré-inscription :</p>
            <ul className="mt-3 space-y-2 text-sm text-mist-700">
              {LEVEL_BY_CODE[level]?.registration.map((r) => (
                <li key={r} className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sun-500" />{r}</li>
              ))}
            </ul>
          </div>
          <div className="card p-6">
            <h3 className="flex items-center gap-2 font-bold text-brand-900"><Wallet className="size-5 text-brand-600" /> Tarifs {LEVEL_BY_CODE[level]?.label}</h3>
            {fees.isLoading || !fee ? (
              <Skeleton className="mt-4 h-16" />
            ) : (
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-mist-500">Frais d'inscription</dt><dd className="font-bold text-brand-900">{formatAr(fee.registrationFee)}</dd></div>
                <div className="flex justify-between"><dt className="text-mist-500">Mensualité</dt><dd className="font-bold text-brand-900">{formatAr(fee.monthlyFee)}</dd></div>
              </dl>
            )}
          </div>
        </aside>
      </section>
    </PublicLayout>
  );
}
