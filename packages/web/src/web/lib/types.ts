// Domain types for LE MEILLEUR. These mirror what the future API / database will return.

export type LevelCode = "JE" | "PS" | "MS" | "GS" | "CP" | "CE1" | "CE2" | "CM1" | "CM2";

export interface Level {
  code: LevelCode;
  label: string;
  cycle: "Maternelle" | "Élémentaire";
}

export interface SchoolClass {
  id: string;
  name: string;
  level: LevelCode;
  teacherId: string | null;
  capacity: number;
  room: string;
  schoolYear: string;
}

export interface Parent {
  id: string;
  name: string;
  relation: "Père" | "Mère" | "Tuteur" | "Tutrice" | "Autre";
  phone: string;
  email: string;
  profession: string;
}

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export interface StudentDocument {
  id: string;
  name: string;
  addedAt: string;
}

export type StudentStatus = "actif" | "archivé";
export type Gender = "F" | "M";

export interface Student {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  birthDate: string;
  classId: string | null;
  status: StudentStatus;
  address: string;
  medicalNotes: string;
  photoColor: string;
  enrolledAt: string;
  schoolYear: string;
  /** Réduction accordée sur les mensualités, en pourcentage (0-100). */
  reductionPercent: number;
  /** Exonération totale des frais de scolarité. */
  exempt: boolean;
  parents: Parent[];
  emergencyContacts: EmergencyContact[];
  documents: StudentDocument[];
  archivedAt?: string;
}

export type TeacherType = "enseignant" | "administratif";

export interface Teacher {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  type: TeacherType;
  role: string;
  subject: string;
  phone: string;
  email: string;
  hireDate: string;
}

export interface FeeStructure {
  level: LevelCode;
  registrationFee: number;
  monthlyFee: number;
}

export const CHARGE_MONTHS = [
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
] as const;

export type ChargeKind = "inscription" | "mensualité";

export interface Charge {
  id: string;
  studentId: string;
  schoolYear: string;
  kind: ChargeKind;
  label: string;
  dueDate: string;
  /** Montant dû après réduction ou exonération. */
  amountDue: number;
}

export type PaymentMethod = "Espèces" | "Mobile money" | "Virement" | "Chèque";

export interface Payment {
  id: string;
  receiptNumber: string;
  studentId: string;
  chargeId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  cashier: string;
}

export type InscriptionStatus = "en_attente" | "incomplet" | "validée" | "rejetée" | "admise";

export interface Inscription {
  id: string;
  reference: string;
  childFirstName: string;
  childLastName: string;
  birthDate: string;
  requestedLevel: LevelCode;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  message: string;
  status: InscriptionStatus;
  missingDocuments: string[];
  assignedClassId: string | null;
  rejectionReason: string;
  studentId: string | null;
  submittedAt: string;
}

export type EventCategory = "Fête scolaire" | "Journée culturelle" | "Activité sportive" | "Sortie pédagogique" | "Cérémonie & réunion";

export interface SchoolEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  category: EventCategory;
  location: string;
  description: string;
}

export type NewsCategory = "Annonce" | "Information" | "Communiqué";

export interface NewsItem {
  id: string;
  title: string;
  date: string;
  category: NewsCategory;
  important: boolean;
  body: string;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  caption: string;
}

export interface GalleryAlbum {
  id: string;
  title: string;
  schoolYear: string;
  photos: GalleryPhoto[];
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string;
  status: "present" | "absent" | "retard";
}

export interface LeaveRequest {
  id: string;
  employeeName: string;
  type: string;
  startDate: string;
  endDate: string;
  status: "en_attente" | "approuvé" | "refusé";
}

export interface ActivityItem {
  id: string;
  at: string;
  text: string;
  kind: "paiement" | "inscription" | "élève" | "classe" | "annonce" | "compte";
}

export interface DemoAccount {
  id: string;
  role: RoleId;
  name: string;
  title: string;
  /** Pour un parent : id de l'élève dont il est le parent. */
  childrenIds?: string[];
}

export type RoleId =
  | "admin"
  | "directeur"
  | "rh"
  | "comptable"
  | "enseignant"
  | "secretaire"
  | "parent";

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  sentAt: string;
}

export type AccountRequestStatus = "en_attente" | "validé" | "activé" | "annulé";

/** Demande de compte déposée depuis le site public. Le mot de passe n'est stocké que sous forme de hash salé. */
export interface AccountRequest {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  requestedRole: RoleId;
  passwordHash: string;
  status: AccountRequestStatus;
  submittedAt: string;
  validatedAt: string | null;
  activatedAt: string | null;
  cancelledAt: string | null;
}

export interface SchoolData {
  version: number;
  /** Messages reçus depuis le formulaire de contact du site public. */
  messages?: ContactMessage[];
  /** Demandes de compte déposées depuis le site public. */
  accountRequests?: AccountRequest[];
  /** Mots de passe personnalisés des comptes de démonstration (id de compte → hash). */
  accountPasswords?: Record<string, string>;
  schoolYear: string;
  classes: SchoolClass[];
  students: Student[];
  teachers: Teacher[];
  fees: FeeStructure[];
  charges: Charge[];
  payments: Payment[];
  inscriptions: Inscription[];
  events: SchoolEvent[];
  news: NewsItem[];
  albums: GalleryAlbum[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  activity: ActivityItem[];
  subjects: Subject[];
  grades: Grade[];
  receiptSeq: number;
  inscriptionSeq: number;
  matriculeSeq: number;
}

export type Term = 1 | 2 | 3;
export const TERMS: Term[] = [1, 2, 3];
export const TERM_LABELS: Record<Term, string> = { 1: "1er trimestre", 2: "2e trimestre", 3: "3e trimestre" };

/** Jardin d'enfants et maternelle : observations pédagogiques. Élémentaire : notes sur 20. */
export type EvaluationMode = "note" | "observation";

export interface Subject {
  id: string;
  name: string;
  level: LevelCode;
  /** Coefficient utilisé pour la moyenne générale. */
  coefficient: number;
  /** Enseignant qui assure la matière à ce niveau. */
  teacherId: string | null;
  evaluation: EvaluationMode;
}

export interface Grade {
  id: string;
  studentId: string;
  subjectId: string;
  term: Term;
  /** Note sur 20 (null pour une évaluation par observation). */
  value: number | null;
  /** Appréciation ou observation de l'enseignant. */
  comment: string;
  /** Enseignant qui a saisi la note. */
  teacherId: string | null;
  recordedAt: string;
}
