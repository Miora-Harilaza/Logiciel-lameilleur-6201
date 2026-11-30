import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useLocation } from "wouter";
import { AlertTriangle, Ban, CheckCircle2, ClipboardList, Eye, FileWarning, GraduationCap, UserCheck } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, Field, PageHeader, Spinner } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { errorMessage, useToast } from "@/components/ui/toast";
import {
  useAdmitInscription,
  useClasses,
  useInscriptions,
  useMarkIncomplete,
  useRejectInscription,
  useValidateInscription,
} from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { SCHOOL_YEAR } from "@/lib/data";
import { can } from "@/lib/permissions";
import { zodResolve } from "@/lib/form";
import { formatDate, formatDateTime } from "@/lib/format";
import { LEVEL_BY_CODE, levelLabel } from "@/lib/levels";
import type { Inscription, InscriptionStatus, SchoolClass } from "@/lib/types";

export default function AdminInscriptionsPage() {
  return (
    <RouteGuard area="admin" permission="inscriptions.read">
      <AdminLayout title="Inscriptions">
        <InscriptionsView />
      </AdminLayout>
    </RouteGuard>
  );
}

const STATUS_LABEL: Record<InscriptionStatus, string> = {
  en_attente: "En attente",
  incomplet: "Dossier incomplet",
  validée: "Validée",
  rejetée: "Rejetée",
  admise: "Admise",
};

const STATUS_TONE: Record<InscriptionStatus, "amber" | "red" | "blue" | "slate" | "green"> = {
  en_attente: "amber",
  incomplet: "red",
  validée: "blue",
  rejetée: "slate",
  admise: "green",
};

type Action = "incomplete" | "reject" | "validate" | "admit" | null;

function StatusBadge({ status }: { status: InscriptionStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

function InscriptionsView() {
  const { role } = useAuth();
  const [, navigate] = useLocation();
  const toast = useToast();
  const inscriptions = useInscriptions();
  const classes = useClasses();

  const [statusFilter, setStatusFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [action, setAction] = useState<Action>(null);

  const canWrite = can(role, "inscriptions.write");
  const classList = useMemo(() => classes.data ?? [], [classes.data]);
  const classById = useMemo(() => Object.fromEntries(classList.map((c) => [c.id, c])), [classList]);

  const rows = useMemo(
    () => (inscriptions.data ?? []).filter((i) => !statusFilter || i.status === statusFilter),
    [inscriptions.data, statusFilter],
  );

  // Lu depuis la requête à chaque rendu : la fiche reflète toujours l'état après une écriture.
  const selected = (inscriptions.data ?? []).find((i) => i.id === selectedId) ?? null;
  const pendingCount = (inscriptions.data ?? []).filter((i) => i.status === "en_attente" || i.status === "incomplet").length;

  const columns: Column<Inscription>[] = [
    {
      key: "reference",
      header: "Référence",
      sortValue: (i) => i.reference,
      render: (i) => <span className="font-mono text-xs font-semibold text-brand-700">{i.reference}</span>,
    },
    {
      key: "child",
      header: "Enfant",
      sortValue: (i) => `${i.childLastName} ${i.childFirstName}`,
      render: (i) => (
        <div>
          <p className="font-semibold text-brand-900">{i.childFirstName} {i.childLastName}</p>
          <p className="text-xs text-mist-500">Né(e) le {formatDate(i.birthDate)}</p>
        </div>
      ),
    },
    {
      key: "level",
      header: "Niveau",
      sortValue: (i) => i.requestedLevel,
      render: (i) => levelLabel(i.requestedLevel),
    },
    {
      key: "parent",
      header: "Parent",
      sortValue: (i) => i.parentName,
      render: (i) => (
        <div>
          <p>{i.parentName}</p>
          <p className="text-xs text-mist-500">{i.parentPhone}</p>
        </div>
      ),
    },
    {
      key: "submittedAt",
      header: "Soumise le",
      sortValue: (i) => i.submittedAt,
      render: (i) => <span className="whitespace-nowrap text-mist-600">{formatDateTime(i.submittedAt)}</span>,
    },
    {
      key: "status",
      header: "Statut",
      sortValue: (i) => STATUS_LABEL[i.status],
      render: (i) => <StatusBadge status={i.status} />,
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (i) => (
        <button
          type="button"
          className="btn-ghost px-2 py-1"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedId(i.id);
          }}
          aria-label={`Voir la demande ${i.reference}`}
        >
          <Eye className="size-4" />
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Demandes d'inscription"
        description={`${pendingCount} demande(s) à traiter pour l'année ${SCHOOL_YEAR}.`}
      />

      <DataTable<Inscription>
        rows={rows}
        columns={columns}
        rowKey={(i) => i.id}
        searchText={(i) => `${i.reference} ${i.childFirstName} ${i.childLastName} ${i.parentName} ${i.parentPhone} ${i.requestedLevel}`}
        searchPlaceholder="Rechercher une demande…"
        isLoading={inscriptions.isLoading}
        onRowClick={(i) => setSelectedId(i.id)}
        defaultSortKey="submittedAt"
        defaultSortDir="desc"
        filters={
          <select className="input w-auto" aria-label="Filtrer par statut" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tous les statuts</option>
            {(Object.keys(STATUS_LABEL) as InscriptionStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        }
        emptyIcon={ClipboardList}
        emptyTitle="Aucune demande"
        emptyDescription="Les demandes envoyées depuis le formulaire d'admission apparaîtront ici."
      />

      {selected && !action && (
        <DetailModal
          inscription={selected}
          classById={classById}
          canWrite={canWrite}
          onClose={() => setSelectedId(null)}
          onAction={setAction}
          onOpenStudent={(id) => {
            setSelectedId(null);
            navigate(`/admin/eleves/${id}`);
          }}
        />
      )}

      {selected && action === "incomplete" && (
        <IncompleteModal
          inscription={selected}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            toast.success("Dossier marqué incomplet.");
          }}
        />
      )}
      {selected && action === "reject" && (
        <RejectModal
          inscription={selected}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            setSelectedId(null);
            toast.success("Demande rejetée.");
          }}
        />
      )}
      {selected && action === "validate" && (
        <ValidateModal
          inscription={selected}
          classes={classList}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            toast.success("Demande validée. Vous pouvez maintenant la transformer en dossier élève.");
          }}
        />
      )}
      {selected && action === "admit" && (
        <AdmitConfirm
          inscription={selected}
          onClose={() => setAction(null)}
          onDone={(studentName) => {
            setAction(null);
            setSelectedId(null);
            toast.success(`${studentName} est admis(e) : dossier élève créé.`);
          }}
        />
      )}
    </>
  );
}

interface DetailProps {
  inscription: Inscription;
  classById: Record<string, SchoolClass>;
  canWrite: boolean;
  onClose: () => void;
  onAction: (action: Action) => void;
  onOpenStudent: (studentId: string) => void;
}

function DetailModal({ inscription: i, classById, canWrite, onClose, onAction, onOpenStudent }: DetailProps) {
  const level = LEVEL_BY_CODE[i.requestedLevel];
  const assigned = i.assignedClassId ? classById[i.assignedClassId] : undefined;
  const open = i.status === "en_attente" || i.status === "incomplet";

  const footer = (
    <div className="flex w-full flex-wrap justify-end gap-2">
      {!canWrite && <p className="mr-auto self-center text-xs text-mist-500">Lecture seule : votre rôle ne peut pas traiter les demandes.</p>}
      {canWrite && open && (
        <>
          <button type="button" className="btn-danger" onClick={() => onAction("reject")}>
            <Ban className="size-4" /> Rejeter
          </button>
          <button type="button" className="btn-secondary" onClick={() => onAction("incomplete")}>
            <FileWarning className="size-4" /> Dossier incomplet
          </button>
          <button type="button" className="btn-primary" onClick={() => onAction("validate")}>
            <CheckCircle2 className="size-4" /> Valider
          </button>
        </>
      )}
      {canWrite && i.status === "validée" && (
        <button type="button" className="btn-accent" onClick={() => onAction("admit")}>
          <GraduationCap className="size-4" /> Transformer en dossier élève
        </button>
      )}
      {i.status === "admise" && i.studentId && (
        <button type="button" className="btn-primary" onClick={() => onOpenStudent(i.studentId!)}>
          <UserCheck className="size-4" /> Voir le dossier élève
        </button>
      )}
      <button type="button" className="btn-secondary" onClick={onClose}>
        Fermer
      </button>
    </div>
  );

  return (
    <Modal open onClose={onClose} title={`Demande ${i.reference}`} description={`Soumise le ${formatDateTime(i.submittedAt)}`} size="lg" footer={footer}>
      <div className="space-y-5 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={i.status} />
          {assigned && <Badge tone="blue">Classe : {assigned.name}</Badge>}
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <Info label="Enfant" value={`${i.childFirstName} ${i.childLastName}`} />
          <Info label="Date de naissance" value={formatDate(i.birthDate)} />
          <Info label="Niveau demandé" value={level ? level.label : i.requestedLevel} />
          <Info label="Parent / tuteur" value={i.parentName} />
          <Info label="Téléphone" value={i.parentPhone} />
          <Info label="Email" value={i.parentEmail} />
        </dl>

        {i.message && (
          <div>
            <p className="label">Message du parent</p>
            <p className="rounded-xl bg-mist-50 p-3 text-mist-700">{i.message}</p>
          </div>
        )}

        {i.missingDocuments.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-2 font-semibold text-amber-800">
              <AlertTriangle className="size-4" /> Documents manquants
            </p>
            <ul className="mt-2 list-inside list-disc text-amber-900">
              {i.missingDocuments.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        )}

        {i.status === "rejetée" && i.rejectionReason && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
            <p className="font-semibold">Motif du rejet</p>
            <p className="mt-1">{i.rejectionReason}</p>
          </div>
        )}

        {level && (
          <div>
            <p className="label">Pièces attendues pour le niveau {level.label}</p>
            <ul className="list-inside list-disc text-mist-700">
              {level.registration.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-mist-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-brand-900">{value || "—"}</dd>
    </div>
  );
}

/* ---------- Dossier incomplet ---------- */

const incompleteSchema = z.object({
  missing: z.array(z.string()).min(1, "Cochez au moins un document manquant"),
});
type IncompleteValues = z.infer<typeof incompleteSchema>;

function IncompleteModal({ inscription: i, onClose, onDone }: { inscription: Inscription; onClose: () => void; onDone: () => void }) {
  const mark = useMarkIncomplete();
  const toast = useToast();
  const docs = LEVEL_BY_CODE[i.requestedLevel]?.registration ?? [];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IncompleteValues>({
    resolver: zodResolve(incompleteSchema),
    defaultValues: { missing: i.missingDocuments },
  });

  async function onSubmit(v: IncompleteValues) {
    try {
      await mark.mutateAsync({ id: i.id, missing: v.missing });
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Marquer le dossier incomplet"
      description={`${i.childFirstName} ${i.childLastName} · ${i.reference}`}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={isSubmitting}>Annuler</button>
          <button type="submit" form="incomplete-form" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting && <Spinner />} Enregistrer
          </button>
        </>
      }
    >
      <form id="incomplete-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Documents manquants *" error={errors.missing?.message} hint="La famille sera invitée à compléter ces pièces.">
          <div className="mt-2 space-y-2">
            {docs.map((d) => (
              <label key={d} className="flex cursor-pointer items-start gap-3 rounded-xl border border-mist-200 p-3 text-sm hover:bg-mist-50">
                <input type="checkbox" value={d} className="mt-0.5 size-4 accent-brand-600" {...register("missing")} />
                <span>{d}</span>
              </label>
            ))}
          </div>
        </Field>
      </form>
    </Modal>
  );
}

/* ---------- Rejet ---------- */

const rejectSchema = z.object({
  reason: z.string().trim().min(10, "Expliquez le motif (10 caractères minimum)").max(300, "300 caractères maximum"),
});
type RejectValues = z.infer<typeof rejectSchema>;

function RejectModal({ inscription: i, onClose, onDone }: { inscription: Inscription; onClose: () => void; onDone: () => void }) {
  const reject = useRejectInscription();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RejectValues>({ resolver: zodResolve(rejectSchema), defaultValues: { reason: "" } });

  async function onSubmit(v: RejectValues) {
    try {
      await reject.mutateAsync({ id: i.id, reason: v.reason });
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Rejeter la demande"
      description={`${i.childFirstName} ${i.childLastName} · ${i.reference}`}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={isSubmitting}>Annuler</button>
          <button type="submit" form="reject-form" className="btn-danger" disabled={isSubmitting}>
            {isSubmitting && <Spinner />} Rejeter la demande
          </button>
        </>
      }
    >
      <form id="reject-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Motif du rejet *" htmlFor="reason" error={errors.reason?.message} hint="Le motif est conservé dans le dossier et visible par l'équipe administrative.">
          <textarea id="reason" rows={4} className="input" aria-invalid={!!errors.reason} {...register("reason")} />
        </Field>
      </form>
    </Modal>
  );
}

/* ---------- Validation ---------- */

const validateSchema = z.object({
  classId: z.string().min(1, "Choisissez une classe"),
});
type ValidateValues = z.infer<typeof validateSchema>;

function ValidateModal({ inscription: i, classes, onClose, onDone }: { inscription: Inscription; classes: SchoolClass[]; onClose: () => void; onDone: () => void }) {
  const validate = useValidateInscription();
  const toast = useToast();
  const blocked = i.missingDocuments.length > 0;

  // Classes du niveau demandé en priorité ; toutes les classes en repli.
  const sameLevel = classes.filter((c) => c.level === i.requestedLevel);
  const options = sameLevel.length > 0 ? sameLevel : classes;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ValidateValues>({
    resolver: zodResolve(validateSchema),
    defaultValues: { classId: options[0]?.id ?? "" },
  });

  async function onSubmit(v: ValidateValues) {
    try {
      await validate.mutateAsync({ id: i.id, classId: v.classId });
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Valider l'inscription"
      description={`${i.childFirstName} ${i.childLastName} · ${i.reference}`}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={isSubmitting}>Annuler</button>
          <button type="submit" form="validate-form" className="btn-primary" disabled={isSubmitting || blocked || options.length === 0}>
            {isSubmitting && <Spinner />} Valider
          </button>
        </>
      }
    >
      {blocked && (
        <div role="alert" className="mb-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>Validation impossible : des documents manquent encore ({i.missingDocuments.join(", ")}).</p>
        </div>
      )}
      <form id="validate-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Classe d'affectation *" htmlFor="classId" error={errors.classId?.message} hint={sameLevel.length === 0 ? `Aucune classe n'existe pour le niveau ${levelLabel(i.requestedLevel)} : toutes les classes sont proposées.` : undefined}>
          <select id="classId" className="input" aria-invalid={!!errors.classId} {...register("classId")}>
            {options.length === 0 && <option value="">Aucune classe disponible</option>}
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({levelLabel(c.level)})
              </option>
            ))}
          </select>
        </Field>
      </form>
    </Modal>
  );
}

/* ---------- Admission (création du dossier élève) ---------- */

function AdmitConfirm({ inscription: i, onClose, onDone }: { inscription: Inscription; onClose: () => void; onDone: (studentName: string) => void }) {
  const admit = useAdmitInscription();
  const toast = useToast();

  async function confirm() {
    try {
      await admit.mutateAsync(i.id);
      onDone(`${i.childFirstName} ${i.childLastName}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <ConfirmDialog
      open
      onClose={onClose}
      onConfirm={confirm}
      title="Transformer en dossier élève"
      message={
        <>
          Un dossier élève sera créé pour <strong>{i.childFirstName} {i.childLastName}</strong> et rattaché à la classe affectée.
          Les informations (adresse, réduction, contacts) devront être complétées sur la fiche élève.
        </>
      }
      confirmLabel="Créer le dossier"
      tone="primary"
      pending={admit.isPending}
    />
  );
}
