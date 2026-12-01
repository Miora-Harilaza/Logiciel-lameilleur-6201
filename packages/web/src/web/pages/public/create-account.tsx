import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "wouter";
import { z } from "zod";
import { CheckCircle2, UserPlus } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { PageBanner } from "@/components/public/section";
import { Field } from "@/components/ui/misc";
import { useToast, errorMessage } from "@/components/ui/toast";
import { useCreateAccountRequest } from "@/queries/school";
import { EMAIL_RE, PHONE_RE, zodResolve } from "@/lib/form";
import { ROLE_LABELS } from "@/lib/permissions";
import type { RoleId } from "@/lib/types";

// Le directeur n'est pas attribuable depuis le site public.
const REQUESTABLE_ROLES: RoleId[] = ["enseignant", "secretaire", "comptable", "rh", "parent", "admin"];

const schema = z
  .object({
    firstName: z.string().trim().min(2, "Prénom requis").max(60),
    lastName: z.string().trim().min(2, "Nom requis").max(60),
    email: z.string().trim().regex(EMAIL_RE, "Adresse email invalide"),
    phone: z.string().trim().refine((v) => v === "" || PHONE_RE.test(v), "Numéro de téléphone invalide"),
    requestedRole: z.enum(REQUESTABLE_ROLES as [RoleId, ...RoleId[]], { errorMap: () => ({ message: "Choisissez un rôle" }) }),
    password: z.string().min(8, "Au moins 8 caractères").max(128),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Les mots de passe ne correspondent pas" });

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  requestedRole: "parent",
  password: "",
  confirmPassword: "",
};

export function CreateAccountPage() {
  const create = useCreateAccountRequest();
  const toast = useToast();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolve(schema), defaultValues: EMPTY });

  async function onSubmit({ confirmPassword: _ignored, ...values }: FormValues) {
    try {
      await create.mutateAsync(values);
      setSubmittedEmail(values.email);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Compte"
        title="Créer un compte"
        description="Demandez un accès à l'espace privé. Un administrateur valide votre demande, puis active votre compte."
        image="/images/recreation.jpg"
      />
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        {submittedEmail ? (
          <div className="card space-y-4 p-6 text-center sm:p-10">
            <CheckCircle2 className="mx-auto size-12 text-brand-600" />
            <h2 className="text-xl font-extrabold text-brand-900">Demande envoyée</h2>
            <p className="text-sm text-mist-700">
              Votre demande pour <strong>{submittedEmail}</strong> est en attente de validation. Vous pourrez vous connecter une fois
              votre compte activé par l'administration.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/connexion" className="btn-primary">Aller à la connexion</Link>
              <Link href="/" className="btn-secondary">Retour à l'accueil</Link>
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="card space-y-5 p-6 sm:p-8" aria-label="Demande de création de compte">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Prénom *" htmlFor="firstName" error={errors.firstName?.message}>
                <input id="firstName" className="input" aria-invalid={!!errors.firstName} autoComplete="off" {...register("firstName")} />
              </Field>
              <Field label="Nom *" htmlFor="lastName" error={errors.lastName?.message}>
                <input id="lastName" className="input" aria-invalid={!!errors.lastName} autoComplete="off" {...register("lastName")} />
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Email *" htmlFor="email" error={errors.email?.message}>
                <input id="email" type="email" className="input" aria-invalid={!!errors.email} autoComplete="email" {...register("email")} />
              </Field>
              <Field label="Téléphone" htmlFor="phone" error={errors.phone?.message}>
                <input id="phone" type="tel" className="input" aria-invalid={!!errors.phone} autoComplete="tel" {...register("phone")} />
              </Field>
            </div>
            <Field label="Rôle souhaité *" htmlFor="requestedRole" error={errors.requestedRole?.message}>
              <select id="requestedRole" className="input" aria-invalid={!!errors.requestedRole} {...register("requestedRole")}>
                {REQUESTABLE_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Mot de passe *" htmlFor="password" error={errors.password?.message} hint="8 caractères minimum">
                <input id="password" type="password" className="input" aria-invalid={!!errors.password} autoComplete="new-password" {...register("password")} />
              </Field>
              <Field label="Confirmer le mot de passe *" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
                <input
                  id="confirmPassword"
                  type="password"
                  className="input"
                  aria-invalid={!!errors.confirmPassword}
                  autoComplete="new-password"
                  {...register("confirmPassword")}
                />
              </Field>
            </div>
            <button type="submit" className="btn-primary w-full py-3" disabled={create.isPending}>
              <UserPlus className="size-4" /> {create.isPending ? "Envoi en cours…" : "Envoyer la demande"}
            </button>
            <p className="text-center text-sm text-mist-600">
              Déjà un compte ? <Link href="/connexion" className="font-semibold text-brand-700 hover:underline">Se connecter</Link>
            </p>
          </form>
        )}
      </section>
    </PublicLayout>
  );
}
