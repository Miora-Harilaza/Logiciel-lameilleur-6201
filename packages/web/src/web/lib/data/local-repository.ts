import type {
  AccountRequest,
  ActivityItem,
  AttendanceRecord,
  Charge,
  ContactMessage,
  EvaluationMode,
  FeeStructure,
  GalleryAlbum,
  Grade,
  Inscription,
  LeaveRequest,
  LevelCode,
  NewsItem,
  Payment,
  SchoolClass,
  SchoolData,
  SchoolEvent,
  Student,
  Subject,
  Term,
} from "../types";
import { CHARGE_MONTHS } from "../types";
import type { DemoAccount } from "../types";
import { ROLE_LABELS } from "../permissions";
import { client } from "../api";
import { queueSave } from "./sync";
import { LEVEL_BY_CODE } from "../levels";
import { buildSeed, DEMO_ACCOUNTS, monthDate, SCHOOL_YEAR, TODAY } from "./seed";
import { DEMO_PASSWORDS } from "./demo-passwords";
import type {
  AccountLoginResult,
  AccountRequestInput,
  ManagedAccount,
  ChargeStatus,
  ClassReport,
  ContactInput,
  DashboardStats,
  EventInput,
  GradeInput,
  InscriptionRequestInput,
  PaymentInput,
  ReportRow,
  Repository,
  StudentAccount,
  StudentInput,
  StudentReport,
  SubjectInput,
  TermResult,
} from "./repository";

const SCHEMA_VERSION = 2;

// ---------- persistence ----------
// Les données vivent en mémoire pendant la session ; elles sont chargées depuis Turso
// au démarrage (hydrate) et renvoyées en entier à chaque modification (queueSave).

let cache: SchoolData | null = null;
let hydrating: Promise<void> | null = null;

/** Charge l'état depuis le serveur (Turso). Crée le jeu de démonstration si la base est vide. */
export function hydrate(force = false): Promise<void> {
  if (cache && !force) return Promise.resolve();
  if (!hydrating) {
    hydrating = (async () => {
      const { data } = await client.school.getState();
      if (data) {
        try {
          const parsed = JSON.parse(data) as SchoolData;
          if (parsed.version === SCHEMA_VERSION) {
            cache = parsed;
            return;
          }
        } catch {
          // données corrompues : on repart du jeu de démonstration
        }
      }
      cache = buildSeed();
      persist();
    })().finally(() => {
      hydrating = null;
    });
  }
  return hydrating;
}

function load(): SchoolData {
  if (!cache) throw new Error("Les données ne sont pas encore chargées.");
  return cache;
}

function persist() {
  if (!cache) return;
  queueSave(JSON.stringify(cache));
}

/** Exécute une modification sur les données puis persiste. */
function write<T>(fn: (data: SchoolData) => T): T {
  const data = load();
  const result = fn(data);
  persist();
  return result;
}

function latency<T>(value: T): Promise<T> {
  const ms = 120 + Math.random() * 180;
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
}

function fail(message: string): never {
  throw new Error(message);
}

function log(data: SchoolData, text: string, kind: ActivityItem["kind"]) {
  data.activity.unshift({ id: `a${Date.now()}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), text, kind });
  data.activity = data.activity.slice(0, 30);
}

// ---------- comptes demandés ----------
// Hash SHA-256 salé : "sel:empreinte". Suffisant pour la démo locale, pas pour une vraie authentification.

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password: string, salt?: string): Promise<string> {
  const actualSalt = salt ?? toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${actualSalt}:${password}`));
  return `${actualSalt}:${toHex(digest)}`;
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const salt = stored.split(":")[0];
  if (!salt) return false;
  return (await hashPassword(password, salt)) === stored;
}

function requestsOf(data: SchoolData): AccountRequest[] {
  data.accountRequests ??= [];
  return data.accountRequests;
}

/** Préfixe des identifiants de compte issus d'une demande : "req-<id de la demande>". */
const REQUEST_ACCOUNT_PREFIX = "req-";

/**
 * Compte connecté à partir d'une demande activée. Synchrone : lit le cache déjà chargé.
 * Renvoie null si le compte n'existe pas, n'est pas activé, ou n'est pas un compte de demande.
 */
export function resolveRequestedAccount(accountId: string): DemoAccount | null {
  if (!cache || !accountId.startsWith(REQUEST_ACCOUNT_PREFIX)) return null;
  const request = (cache.accountRequests ?? []).find((r) => `${REQUEST_ACCOUNT_PREFIX}${r.id}` === accountId);
  if (!request || request.status !== "activé") return null;
  return {
    id: accountId,
    role: request.requestedRole,
    name: `${request.firstName} ${request.lastName}`,
    title: ROLE_LABELS[request.requestedRole],
    ...(request.requestedRole === "parent" ? { childrenIds: [] } : {}),
  };
}

function accountRequestOf(data: SchoolData, id: string): AccountRequest {
  return requestsOf(data).find((r) => r.id === id) ?? fail("Demande introuvable.");
}

function accountLabel(request: AccountRequest): string {
  return `${request.firstName} ${request.lastName} (${ROLE_LABELS[request.requestedRole]})`;
}

function trimEvent(input: EventInput): Omit<SchoolEvent, "id"> {
  return {
    title: input.title.trim(),
    date: input.date,
    time: input.time.trim(),
    category: input.category,
    location: input.location.trim(),
    description: input.description.trim(),
  };
}

// ---------- derived values ----------

function feeFor(data: SchoolData, level: LevelCode): FeeStructure {
  return data.fees.find((f) => f.level === level) ?? { level, registrationFee: 0, monthlyFee: 0 };
}

function levelOfClass(data: SchoolData, classId: string | null): LevelCode | null {
  if (!classId) return null;
  return data.classes.find((c) => c.id === classId)?.level ?? null;
}

function factorFor(student: Pick<Student, "exempt" | "reductionPercent">) {
  return student.exempt ? 0 : 1 - student.reductionPercent / 100;
}

function chargeStatus(charge: Charge, payments: Payment[]): ChargeStatus {
  const paid = payments.filter((p) => p.chargeId === charge.id).reduce((s, p) => s + p.amount, 0);
  const remaining = Math.max(0, charge.amountDue - paid);
  let status: ChargeStatus["status"];
  if (charge.amountDue === 0) status = "exonéré";
  else if (remaining === 0) status = "payé";
  else if (paid > 0) status = "partiel";
  else status = "impayé";
  return { ...charge, paid, remaining, status };
}

/** Recalcule les montants dus d'un élève après changement de classe, de réduction ou d'exonération. */
function recomputeCharges(data: SchoolData, student: Student) {
  const level = levelOfClass(data, student.classId);
  if (!level) return;
  const fee = feeFor(data, level);
  const factor = factorFor(student);
  data.charges.forEach((c) => {
    if (c.studentId !== student.id) return;
    const base = c.kind === "inscription" ? fee.registrationFee : fee.monthlyFee;
    c.amountDue = Math.round(base * factor);
  });
}

function createChargesFor(data: SchoolData, student: Student, registrationDate: string) {
  const level = levelOfClass(data, student.classId) ?? "JE";
  const fee = feeFor(data, level);
  const factor = factorFor(student);
  data.charges.push({
    id: `ch-${student.id}-ins`,
    studentId: student.id,
    schoolYear: data.schoolYear,
    kind: "inscription",
    label: "Frais d'inscription",
    dueDate: registrationDate,
    amountDue: Math.round(fee.registrationFee * factor),
  });
  CHARGE_MONTHS.forEach((month, idx) => {
    data.charges.push({
      id: `ch-${student.id}-m${idx}`,
      studentId: student.id,
      schoolYear: data.schoolYear,
      kind: "mensualité",
      label: `Mensualité ${month}`,
      dueDate: monthDate(idx),
      amountDue: Math.round(fee.monthlyFee * factor),
    });
  });
}

function nextMatricule(data: SchoolData): string {
  const n = data.matriculeSeq++;
  return `LM-2026-${String(n).padStart(4, "0")}`;
}

function buildStudent(data: SchoolData, input: StudentInput): Student {
  const id = `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    matricule: nextMatricule(data),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    gender: input.gender,
    birthDate: input.birthDate,
    classId: input.classId,
    status: "actif",
    address: input.address.trim(),
    medicalNotes: input.medicalNotes.trim(),
    photoColor: input.photoColor,
    enrolledAt: TODAY,
    schoolYear: data.schoolYear,
    reductionPercent: input.reductionPercent,
    exempt: input.exempt,
    parents: input.parents.map((p, i) => ({ ...p, id: `p${id}${i}` })),
    emergencyContacts: input.emergencyContacts,
    documents: [],
  };
}

function studentAccount(data: SchoolData, student: Student): StudentAccount {
  const charges = data.charges.filter((c) => c.studentId === student.id).map((c) => chargeStatus(c, data.payments));
  const payments = data.payments.filter((p) => p.studentId === student.id);
  const due = charges.reduce((s, c) => s + c.amountDue, 0);
  const paid = payments.reduce((s, p) => s + p.amount, 0);
  return { student: structuredClone(student), charges, payments, due, paid, balance: Math.max(0, due - paid) };
}

// ---------- notes & matières ----------

const OBSERVATION_LEVELS: LevelCode[] = ["JE", "PS", "MS", "GS"];
const TERM_LIST: Term[] = [1, 2, 3];

function evaluationFor(level: LevelCode): EvaluationMode {
  return OBSERVATION_LEVELS.includes(level) ? "observation" : "note";
}

function gradeFor(data: SchoolData, studentId: string, subjectId: string, term: Term): Grade | undefined {
  return data.grades.find((g) => g.studentId === studentId && g.subjectId === subjectId && g.term === term);
}

/** Moyenne pondérée des matières notées. Les observations n'entrent pas dans la moyenne. */
function average(subjects: Subject[], gradeOf: (subjectId: string) => Grade | undefined): number | null {
  let total = 0;
  let coefficients = 0;
  subjects.forEach((sub) => {
    if (sub.evaluation !== "note") return;
    const value = gradeOf(sub.id)?.value;
    if (value === null || value === undefined) return;
    total += value * sub.coefficient;
    coefficients += sub.coefficient;
  });
  if (coefficients === 0) return null;
  return Math.round((total / coefficients) * 100) / 100;
}

/** Rang = 1 + nombre de moyennes strictement supérieures. Sans moyenne, pas de rang. */
function computeRanks(averages: Map<string, number | null>): Map<string, number | null> {
  const values = [...averages.values()].filter((v): v is number => v !== null);
  const ranks = new Map<string, number | null>();
  averages.forEach((avg, id) => {
    ranks.set(id, avg === null ? null : 1 + values.filter((v) => v > avg).length);
  });
  return ranks;
}

function teacherName(data: SchoolData, id: string | null): string | null {
  if (!id) return null;
  const teacher = data.teachers.find((t) => t.id === id);
  return teacher ? `${teacher.firstName} ${teacher.lastName}` : null;
}

function validateSubjectInput(input: SubjectInput): string {
  const name = input.name.trim();
  if (!name) fail("Le nom de la matière est obligatoire.");
  if (!(input.coefficient > 0)) fail("Le coefficient doit être supérieur à 0.");
  return name;
}

// ---------- repository ----------

export const localRepository: Repository = {
  // Élèves
  async listStudents() {
    return latency(load().students);
  },
  async getStudent(id) {
    return latency(load().students.find((s) => s.id === id) ?? null);
  },
  async createStudent(input) {
    return latency(
      write((data) => {
        const student = buildStudent(data, input);
        data.students.push(student);
        createChargesFor(data, student, TODAY);
        log(data, `Nouvel élève inscrit : ${student.firstName} ${student.lastName}`, "élève");
        return student;
      }),
    );
  },
  async updateStudent(id, input) {
    return latency(
      write((data) => {
        const student = data.students.find((s) => s.id === id) ?? fail("Élève introuvable.");
        Object.assign(student, {
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          gender: input.gender,
          birthDate: input.birthDate,
          classId: input.classId,
          address: input.address.trim(),
          medicalNotes: input.medicalNotes.trim(),
          reductionPercent: input.reductionPercent,
          exempt: input.exempt,
          photoColor: input.photoColor,
          emergencyContacts: input.emergencyContacts,
          parents: input.parents.map((p, i) => ({ ...p, id: student.parents[i]?.id ?? `p${id}${i}` })),
        });
        recomputeCharges(data, student);
        log(data, `Dossier mis à jour : ${student.firstName} ${student.lastName}`, "élève");
        return student;
      }),
    );
  },
  async archiveStudent(id) {
    return latency(
      write((data) => {
        const student = data.students.find((s) => s.id === id) ?? fail("Élève introuvable.");
        student.status = "archivé";
        student.archivedAt = TODAY;
        log(data, `Élève archivé : ${student.firstName} ${student.lastName}`, "élève");
      }),
    );
  },
  async restoreStudent(id) {
    return latency(
      write((data) => {
        const student = data.students.find((s) => s.id === id) ?? fail("Élève introuvable.");
        student.status = "actif";
        delete student.archivedAt;
      }),
    );
  },
  async deleteStudent(id) {
    return latency(
      write((data) => {
        if (data.payments.some((p) => p.studentId === id)) {
          fail("Suppression impossible : cet élève a des paiements enregistrés. Archivez-le plutôt.");
        }
        const student = data.students.find((s) => s.id === id) ?? fail("Élève introuvable.");
        data.students = data.students.filter((s) => s.id !== id);
        data.charges = data.charges.filter((c) => c.studentId !== id);
        data.attendance = data.attendance.filter((a) => a.studentId !== id);
        data.grades = data.grades.filter((g) => g.studentId !== id);
        log(data, `Dossier supprimé : ${student.firstName} ${student.lastName}`, "élève");
      }),
    );
  },
  async getStudentAccount(studentId) {
    const data = load();
    const student = data.students.find((s) => s.id === studentId) ?? fail("Élève introuvable.");
    return latency(studentAccount(data, student));
  },

  // Classes
  async listClasses() {
    return latency(load().classes);
  },
  async getClass(id) {
    return latency(load().classes.find((c) => c.id === id) ?? null);
  },
  async createClass(input) {
    return latency(
      write((data) => {
        const cls: SchoolClass = {
          id: `c${Date.now().toString(36)}`,
          name: input.name.trim(),
          level: input.level,
          teacherId: input.teacherId,
          capacity: input.capacity,
          room: input.room.trim(),
          schoolYear: data.schoolYear,
        };
        data.classes.push(cls);
        log(data, `Classe créée : ${cls.name}`, "classe");
        return cls;
      }),
    );
  },
  async updateClass(id, input) {
    return latency(
      write((data) => {
        const cls = data.classes.find((c) => c.id === id) ?? fail("Classe introuvable.");
        const inClass = data.students.filter((s) => s.classId === id && s.status === "actif").length;
        if (input.capacity < inClass) fail(`La capacité ne peut pas être inférieure aux ${inClass} élèves déjà inscrits.`);
        Object.assign(cls, { name: input.name.trim(), level: input.level, teacherId: input.teacherId, capacity: input.capacity, room: input.room.trim() });
        data.students.filter((s) => s.classId === id).forEach((s) => recomputeCharges(data, s));
        log(data, `Classe modifiée : ${cls.name}`, "classe");
        return cls;
      }),
    );
  },
  async deleteClass(id) {
    return latency(
      write((data) => {
        if (data.students.some((s) => s.classId === id && s.status === "actif")) {
          fail("Impossible de supprimer une classe qui contient des élèves actifs.");
        }
        const cls = data.classes.find((c) => c.id === id) ?? fail("Classe introuvable.");
        data.classes = data.classes.filter((c) => c.id !== id);
        log(data, `Classe supprimée : ${cls.name}`, "classe");
      }),
    );
  },

  // Enseignants
  async listTeachers() {
    return latency(load().teachers);
  },

  // Écolage
  async listFees() {
    return latency(load().fees);
  },
  async updateFee(level, patch) {
    return latency(
      write((data) => {
        const fee = data.fees.find((f) => f.level === level) ?? fail("Niveau inconnu.");
        Object.assign(fee, patch);
        // Les élèves de ce niveau non encore payés reçoivent le nouveau montant.
        data.students.forEach((s) => {
          if (levelOfClass(data, s.classId) === level) recomputeCharges(data, s);
        });
        log(data, `Grille tarifaire mise à jour : ${LEVEL_BY_CODE[level].label}`, "paiement");
        return fee;
      }),
    );
  },
  async listCharges() {
    const data = load();
    return latency(data.charges.map((c) => chargeStatus(c, data.payments)));
  },
  async listPayments() {
    return latency(load().payments);
  },
  async getPayment(id) {
    return latency(load().payments.find((p) => p.id === id) ?? null);
  },
  async recordPayment(input: PaymentInput) {
    return latency(
      write((data) => {
        const charge = data.charges.find((c) => c.id === input.chargeId) ?? fail("Échéance introuvable.");
        if (charge.studentId !== input.studentId) fail("Cette échéance n'appartient pas à cet élève.");
        const status = chargeStatus(charge, data.payments);
        if (input.amount <= 0) fail("Le montant doit être supérieur à 0.");
        if (input.amount > status.remaining) fail(`Le montant dépasse le solde restant (${status.remaining} Ar).`);
        data.receiptSeq++;
        const payment: Payment = {
          id: `pay${data.receiptSeq}`,
          receiptNumber: `REC-2026-${String(data.receiptSeq).padStart(4, "0")}`,
          studentId: input.studentId,
          chargeId: input.chargeId,
          amount: Math.round(input.amount),
          method: input.method,
          paidAt: input.paidAt,
          cashier: "Tahiry Ramilison",
        };
        data.payments.push(payment);
        const student = data.students.find((s) => s.id === input.studentId);
        log(data, `Paiement de ${Math.round(input.amount)} Ar reçu pour ${student?.firstName ?? ""} ${student?.lastName ?? ""}`, "paiement");
        return payment;
      }),
    );
  },

  // Inscriptions
  async listInscriptions() {
    return latency(load().inscriptions);
  },
  async createInscription(input: InscriptionRequestInput) {
    return latency(
      write((data) => {
        data.inscriptionSeq++;
        const item: Inscription = {
          id: `i${Date.now().toString(36)}`,
          reference: `INS-2026-${String(data.inscriptionSeq).padStart(3, "0")}`,
          childFirstName: input.childFirstName.trim(),
          childLastName: input.childLastName.trim(),
          birthDate: input.birthDate,
          requestedLevel: input.requestedLevel,
          parentName: input.parentName.trim(),
          parentPhone: input.parentPhone.trim(),
          parentEmail: input.parentEmail.trim(),
          message: input.message.trim(),
          status: "en_attente",
          missingDocuments: [],
          assignedClassId: null,
          rejectionReason: "",
          studentId: null,
          submittedAt: new Date().toISOString(),
        };
        data.inscriptions.unshift(item);
        log(data, `Nouvelle demande d'inscription : ${item.childFirstName} ${item.childLastName} (${item.requestedLevel})`, "inscription");
        return item;
      }),
    );
  },
  async validateInscription(id, classId) {
    return latency(
      write((data) => {
        const item = data.inscriptions.find((i) => i.id === id) ?? fail("Demande introuvable.");
        if (!["en_attente", "incomplet"].includes(item.status)) fail("Seule une demande en attente peut être validée.");
        if (item.missingDocuments.length > 0) fail("Des documents manquent encore à ce dossier.");
        item.status = "validée";
        item.assignedClassId = classId;
        item.rejectionReason = "";
        log(data, `Inscription validée : ${item.childFirstName} ${item.childLastName}`, "inscription");
        return item;
      }),
    );
  },
  async markInscriptionIncomplete(id, missing) {
    return latency(
      write((data) => {
        const item = data.inscriptions.find((i) => i.id === id) ?? fail("Demande introuvable.");
        item.status = "incomplet";
        item.missingDocuments = missing;
        return item;
      }),
    );
  },
  async rejectInscription(id, reason) {
    return latency(
      write((data) => {
        const item = data.inscriptions.find((i) => i.id === id) ?? fail("Demande introuvable.");
        item.status = "rejetée";
        item.rejectionReason = reason;
        log(data, `Inscription rejetée : ${item.childFirstName} ${item.childLastName}`, "inscription");
        return item;
      }),
    );
  },
  async admitInscription(id) {
    return latency(
      write((data) => {
        const item = data.inscriptions.find((i) => i.id === id) ?? fail("Demande introuvable.");
        if (item.status !== "validée") fail("La demande doit être validée avant d'être transformée en dossier élève.");
        const classId = item.assignedClassId ?? data.classes.find((c) => c.level === item.requestedLevel)?.id ?? null;
        const student = buildStudent(data, {
          firstName: item.childFirstName,
          lastName: item.childLastName,
          gender: "M",
          birthDate: item.birthDate,
          classId,
          address: "",
          medicalNotes: "",
          reductionPercent: 0,
          exempt: false,
          photoColor: "#2563EB",
          parents: [{ name: item.parentName, relation: "Tuteur", phone: item.parentPhone, email: item.parentEmail, profession: "" }],
          emergencyContacts: [],
        });
        data.students.push(student);
        createChargesFor(data, student, TODAY);
        item.status = "admise";
        item.studentId = student.id;
        log(data, `Dossier élève créé : ${student.firstName} ${student.lastName} (${student.matricule})`, "élève");
        return student;
      }),
    );
  },

  // Notes & matières
  async listSubjects() {
    return latency(load().subjects);
  },
  async createSubject(input) {
    return latency(
      write((data) => {
        const name = validateSubjectInput(input);
        const subject: Subject = {
          id: `sub-${input.level}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
          name,
          level: input.level,
          coefficient: input.coefficient,
          teacherId: input.teacherId,
          evaluation: evaluationFor(input.level),
        };
        data.subjects.push(subject);
        log(data, `Matière créée : ${subject.name} (${subject.level})`, "classe");
        return subject;
      }),
    );
  },
  async updateSubject(id, input) {
    return latency(
      write((data) => {
        const subject = data.subjects.find((s) => s.id === id) ?? fail("Matière introuvable.");
        const name = validateSubjectInput(input);
        if (input.level !== subject.level && data.grades.some((g) => g.subjectId === id)) {
          fail("Impossible de changer le niveau : des notes sont déjà saisies pour cette matière.");
        }
        Object.assign(subject, {
          name,
          level: input.level,
          coefficient: input.coefficient,
          teacherId: input.teacherId,
          evaluation: evaluationFor(input.level),
        });
        return subject;
      }),
    );
  },
  async deleteSubject(id) {
    return latency(
      write((data) => {
        const subject = data.subjects.find((s) => s.id === id) ?? fail("Matière introuvable.");
        data.subjects = data.subjects.filter((s) => s.id !== id);
        data.grades = data.grades.filter((g) => g.subjectId !== id);
        log(data, `Matière supprimée : ${subject.name} (${subject.level})`, "classe");
      }),
    );
  },
  async listGrades() {
    return latency(load().grades);
  },
  async saveGrade(input: GradeInput, recordedBy: string | null) {
    return latency(
      write((data) => {
        const subject = data.subjects.find((s) => s.id === input.subjectId) ?? fail("Matière introuvable.");
        const student = data.students.find((s) => s.id === input.studentId) ?? fail("Élève introuvable.");
        if (!TERM_LIST.includes(input.term)) fail("Trimestre invalide.");
        if (levelOfClass(data, student.classId) !== subject.level) {
          fail("Cette matière ne correspond pas au niveau de l'élève.");
        }
        let value: number | null = null;
        if (subject.evaluation === "note") {
          if (input.value === null || !Number.isFinite(input.value) || input.value < 0 || input.value > 20) {
            fail("La note doit être comprise entre 0 et 20.");
          }
          value = input.value;
        }
        const existing = gradeFor(data, input.studentId, input.subjectId, input.term);
        const grade: Grade = {
          id: existing?.id ?? `g-${input.studentId}-${input.subjectId}-${input.term}`,
          studentId: input.studentId,
          subjectId: input.subjectId,
          term: input.term,
          value,
          comment: input.comment.trim(),
          teacherId: recordedBy ?? subject.teacherId,
          recordedAt: new Date().toISOString(),
        };
        if (existing) Object.assign(existing, grade);
        else data.grades.push(grade);
        return grade;
      }),
    );
  },
  async deleteGrade(id) {
    return latency(
      write((data) => {
        if (!data.grades.some((g) => g.id === id)) fail("Note introuvable.");
        data.grades = data.grades.filter((g) => g.id !== id);
      }),
    );
  },
  async getClassReport(classId, term): Promise<ClassReport> {
    const data = load();
    const cls = data.classes.find((c) => c.id === classId) ?? fail("Classe introuvable.");
    const subjects = data.subjects.filter((s) => s.level === cls.level);
    const students = data.students
      .filter((s) => s.classId === classId && s.status === "actif")
      .sort((a, b) => a.lastName.localeCompare(b.lastName, "fr"));
    const averages = new Map<string, number | null>(
      students.map((st): [string, number | null] => [st.id, average(subjects, (sid) => gradeFor(data, st.id, sid, term))]),
    );
    const ranks = computeRanks(averages);
    const rows: ReportRow[] = students.map((st) => ({
      student: st,
      grades: Object.fromEntries(subjects.map((sub) => [sub.id, gradeFor(data, st.id, sub.id, term)])),
      average: averages.get(st.id) ?? null,
      rank: ranks.get(st.id) ?? null,
    }));
    return latency({ classId, className: cls.name, term, subjects, rows, evaluation: evaluationFor(cls.level) });
  },
  async getStudentReport(studentId): Promise<StudentReport | null> {
    const data = load();
    const student = data.students.find((s) => s.id === studentId);
    if (!student) return latency(null);
    const cls = data.classes.find((c) => c.id === student.classId);
    const subjects = cls ? data.subjects.filter((s) => s.level === cls.level) : [];
    const classmates = cls ? data.students.filter((s) => s.classId === cls.id && s.status === "actif") : [];
    const terms: TermResult[] = TERM_LIST.map((term) => {
      const averages = new Map<string, number | null>(
        classmates.map((st): [string, number | null] => [st.id, average(subjects, (sid) => gradeFor(data, st.id, sid, term))]),
      );
      const ranks = computeRanks(averages);
      return {
        term,
        subjects: subjects.map((sub) => {
          const grade = gradeFor(data, studentId, sub.id, term) ?? null;
          return { subject: sub, grade, teacherName: teacherName(data, grade?.teacherId ?? sub.teacherId) };
        }),
        average: average(subjects, (sid) => gradeFor(data, studentId, sid, term)),
        rank: ranks.get(studentId) ?? null,
        classSize: classmates.length,
      };
    });
    return latency({ student, className: cls?.name ?? "—", terms });
  },

  // Contenu public
  async listEvents(): Promise<SchoolEvent[]> {
    return latency(load().events);
  },
  async createEvent(input) {
    return latency(
      write((data) => {
        const ev: SchoolEvent = { id: `ev${Date.now().toString(36)}`, ...trimEvent(input) };
        data.events.push(ev);
        log(data, `Événement ajouté : ${ev.title}`, "annonce");
        return ev;
      }),
    );
  },
  async updateEvent(id, input) {
    return latency(
      write((data) => {
        const ev = data.events.find((e) => e.id === id) ?? fail("Événement introuvable.");
        Object.assign(ev, trimEvent(input));
        log(data, `Événement modifié : ${ev.title}`, "annonce");
        return ev;
      }),
    );
  },
  async deleteEvent(id) {
    return latency(
      write((data) => {
        const ev = data.events.find((e) => e.id === id) ?? fail("Événement introuvable.");
        data.events = data.events.filter((e) => e.id !== id);
        log(data, `Événement supprimé : ${ev.title}`, "annonce");
      }),
    );
  },
  async listNews(): Promise<NewsItem[]> {
    return latency(load().news);
  },
  async listAlbums(): Promise<GalleryAlbum[]> {
    return latency(load().albums);
  },

  // Contact
  async sendContactMessage(input: ContactInput) {
    return latency(
      write((data) => {
        const message: ContactMessage = {
          id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
          name: input.name.trim(),
          email: input.email.trim(),
          phone: input.phone.trim(),
          subject: input.subject.trim(),
          message: input.message.trim(),
          sentAt: new Date().toISOString(),
        };
        data.messages = [message, ...(data.messages ?? [])];
        return message;
      }),
    );
  },

  // Comptes demandés
  async listAccountRequests() {
    // Le hash ne quitte jamais le dépôt.
    return latency(load().accountRequests ?? []).then((list) => list.map((r) => ({ ...r, passwordHash: "" })));
  },
  async createAccountRequest(input: AccountRequestInput) {
    const email = input.email.trim().toLowerCase();
    const passwordHash = await hashPassword(input.password);
    return latency(
      write((data) => {
        const duplicate = requestsOf(data).some((r) => r.status !== "annulé" && r.email.toLowerCase() === email);
        if (duplicate) fail("Une demande existe déjà avec cette adresse e-mail.");
        const request: AccountRequest = {
          id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          email,
          phone: input.phone.trim(),
          requestedRole: input.requestedRole,
          passwordHash,
          status: "en_attente",
          submittedAt: new Date().toISOString(),
          validatedAt: null,
          activatedAt: null,
          cancelledAt: null,
        };
        requestsOf(data).unshift(request);
        log(data, `Nouvelle demande de compte : ${accountLabel(request)}`, "compte");
        return { ...request, passwordHash: "" };
      }),
    );
  },
  async validateAccountRequest(id) {
    return latency(
      write((data) => {
        const request = accountRequestOf(data, id);
        if (request.status !== "en_attente") fail("Seule une demande en attente peut être validée.");
        request.status = "validé";
        request.validatedAt = new Date().toISOString();
        log(data, `Compte validé : ${accountLabel(request)}`, "compte");
        return { ...request, passwordHash: "" };
      }),
    );
  },
  async activateAccountRequest(id) {
    return latency(
      write((data) => {
        const request = accountRequestOf(data, id);
        if (request.status !== "validé") fail("Seul un compte validé peut être activé.");
        request.status = "activé";
        request.activatedAt = new Date().toISOString();
        log(data, `Compte activé : ${accountLabel(request)}`, "compte");
        return { ...request, passwordHash: "" };
      }),
    );
  },
  async cancelAccountRequest(id) {
    return latency(
      write((data) => {
        const request = accountRequestOf(data, id);
        if (request.status !== "en_attente" && request.status !== "validé") fail("Un compte déjà activé ne peut plus être annulé.");
        request.status = "annulé";
        request.cancelledAt = new Date().toISOString();
        log(data, `Demande de compte annulée : ${accountLabel(request)}`, "compte");
        return { ...request, passwordHash: "" };
      }),
    );
  },
  async listManagedAccounts(): Promise<ManagedAccount[]> {
    const data = load();
    const demo: ManagedAccount[] = DEMO_ACCOUNTS.map((a) => ({
      id: a.id,
      name: a.name,
      title: a.title,
      role: a.role,
      source: "démo",
      customPassword: !!data.accountPasswords?.[a.id],
    }));
    const requested: ManagedAccount[] = requestsOf(data)
      .filter((r) => r.status === "activé")
      .map((r) => ({
        id: `${REQUEST_ACCOUNT_PREFIX}${r.id}`,
        name: `${r.firstName} ${r.lastName}`,
        title: ROLE_LABELS[r.requestedRole],
        role: r.requestedRole,
        source: "demande",
        customPassword: true,
      }));
    return latency([...demo, ...requested]);
  },
  async setAccountPassword(accountId: string, password: string) {
    if (password.length < 8) fail("Le mot de passe doit contenir au moins 8 caractères.");
    const passwordHash = await hashPassword(password);
    return latency(
      write((data) => {
        if (accountId.startsWith(REQUEST_ACCOUNT_PREFIX)) {
          const id = accountId.slice(REQUEST_ACCOUNT_PREFIX.length);
          const request = accountRequestOf(data, id);
          if (request.status !== "activé") fail("Seul un compte activé peut recevoir un nouveau mot de passe.");
          request.passwordHash = passwordHash;
          log(data, `Mot de passe modifié : ${accountLabel(request)}`, "compte");
          return;
        }
        const account = DEMO_ACCOUNTS.find((a) => a.id === accountId) ?? fail("Compte introuvable.");
        data.accountPasswords = { ...data.accountPasswords, [accountId]: passwordHash };
        log(data, `Mot de passe modifié : ${account.name}`, "compte");
      }),
    );
  },
  async checkAccountPassword(accountId: string, password: string): Promise<boolean> {
    if (accountId.startsWith(REQUEST_ACCOUNT_PREFIX)) {
      const request = requestsOf(load()).find((r) => `${REQUEST_ACCOUNT_PREFIX}${r.id}` === accountId);
      return !!request && (await passwordMatches(password, request.passwordHash));
    }
    const custom = load().accountPasswords?.[accountId];
    if (custom) return passwordMatches(password, custom);
    const fallback = DEMO_PASSWORDS[accountId];
    return fallback !== undefined && fallback === password;
  },
  async authenticateAccount(email: string, password: string): Promise<AccountLoginResult> {
    const address = email.trim().toLowerCase();
    const request = requestsOf(load())
      .filter((r) => r.status !== "annulé" && r.email.toLowerCase() === address)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
    if (!request || !(await passwordMatches(password, request.passwordHash))) {
      return latency({ ok: false, reason: "invalide" } as AccountLoginResult);
    }
    if (request.status !== "activé") return latency({ ok: false, reason: "non_activé" } as AccountLoginResult);
    return latency({ ok: true, accountId: `${REQUEST_ACCOUNT_PREFIX}${request.id}` } as AccountLoginResult);
  },

  // Vue d'ensemble
  async listAttendance(): Promise<AttendanceRecord[]> {
    return latency(load().attendance);
  },
  async listLeaves(): Promise<LeaveRequest[]> {
    return latency(load().leaves);
  },
  async getDashboardStats(): Promise<DashboardStats> {
    const data = load();
    const active = data.students.filter((s) => s.status === "actif");
    const statuses = data.charges.map((c) => chargeStatus(c, data.payments));
    const overdue = statuses.filter((c) => c.dueDate <= TODAY && c.remaining > 0);
    const unpaidStudentIds = new Set(overdue.map((c) => c.studentId));
    const today = data.attendance.filter((a) => a.date === TODAY);
    const monthly = CHARGE_MONTHS.map((month, idx) => {
      const monthStart = monthDate(idx).slice(0, 7);
      const amount = data.payments
        .filter((p) => p.paidAt.startsWith(monthStart))
        .reduce((s, p) => s + p.amount, 0);
      return { month: month.slice(0, 3), amount };
    });
    const enrollmentByLevel = data.classes.map((c) => ({
      level: c.level,
      label: c.name,
      count: active.filter((s) => s.classId === c.id).length,
      capacity: c.capacity,
    }));
    return latency({
      totalStudents: active.length,
      totalTeachers: data.teachers.filter((t) => t.type === "enseignant").length,
      totalStaff: data.teachers.filter((t) => t.type === "administratif").length,
      totalClasses: data.classes.length,
      presentToday: today.filter((a) => a.status === "present").length,
      absentToday: today.filter((a) => a.status === "absent").length,
      lateToday: today.filter((a) => a.status === "retard").length,
      revenueYear: data.payments.reduce((s, p) => s + p.amount, 0),
      unpaidAmount: overdue.reduce((s, c) => s + c.remaining, 0),
      unpaidStudents: unpaidStudentIds.size,
      pendingInscriptions: data.inscriptions.filter((i) => i.status === "en_attente" || i.status === "incomplet").length,
      pendingLeaves: data.leaves.filter((l) => l.status === "en_attente").length,
      monthlyRevenue: monthly,
      enrollmentByLevel,
      activity: data.activity.slice(0, 8),
    });
  },
};

export function resetDemoData() {
  cache = buildSeed();
  persist();
}

export { SCHOOL_YEAR };
