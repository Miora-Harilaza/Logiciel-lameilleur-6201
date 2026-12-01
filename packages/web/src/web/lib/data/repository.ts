// Contrat d'accès aux données. Les écrans ne parlent qu'à cette interface.
// Implémentation démo : local-repository.ts. Pour une vraie API, créer une autre implémentation
// (fetch/oRPC) qui respecte les mêmes signatures, puis l'exporter dans repository-instance.ts.

import type {
  AccountRequest,
  ActivityItem,
  AttendanceRecord,
  Charge,
  ContactMessage,
  EmergencyContact,
  FeeStructure,
  GalleryAlbum,
  Inscription,
  LeaveRequest,
  LevelCode,
  NewsItem,
  Parent,
  Payment,
  PaymentMethod,
  RoleId,
  SchoolClass,
  SchoolEvent,
  EventCategory,
  Grade,
  Student,
  Subject,
  Teacher,
  Term,
} from "../types";

export interface StudentInput {
  firstName: string;
  lastName: string;
  gender: "F" | "M";
  birthDate: string;
  classId: string | null;
  address: string;
  medicalNotes: string;
  reductionPercent: number;
  exempt: boolean;
  parents: Omit<Parent, "id">[];
  emergencyContacts: EmergencyContact[];
  photoColor: string;
}

export interface ClassInput {
  name: string;
  level: LevelCode;
  teacherId: string | null;
  capacity: number;
  room: string;
}

export interface EventInput {
  title: string;
  date: string;
  time: string;
  category: EventCategory;
  location: string;
  description: string;
}

export interface PaymentInput {
  studentId: string;
  chargeId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
}

export interface InscriptionRequestInput {
  childFirstName: string;
  childLastName: string;
  birthDate: string;
  requestedLevel: LevelCode;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  message: string;
}

export interface StudentAccount {
  student: Student;
  charges: ChargeStatus[];
  payments: Payment[];
  due: number;
  paid: number;
  balance: number;
}

export interface ChargeStatus extends Charge {
  paid: number;
  remaining: number;
  status: "payé" | "partiel" | "impayé" | "exonéré";
}

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalStaff: number;
  totalClasses: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  revenueYear: number;
  unpaidAmount: number;
  unpaidStudents: number;
  pendingInscriptions: number;
  pendingLeaves: number;
  monthlyRevenue: { month: string; amount: number }[];
  enrollmentByLevel: { level: LevelCode; label: string; count: number; capacity: number }[];
  activity: ActivityItem[];
}

export interface ContactInput {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export interface AccountRequestInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  requestedRole: RoleId;
  password: string;
}

/** Compte géré par l'administration : compte de démonstration ou compte créé depuis le site. */
export interface ManagedAccount {
  id: string;
  name: string;
  title: string;
  role: RoleId;
  source: "démo" | "demande";
  /** Vrai si le mot de passe a été défini par l'administration (sinon, mot de passe par défaut). */
  customPassword: boolean;
}

export type AccountLoginResult = { ok: true; accountId: string } | { ok: false; reason: "invalide" | "non_activé" };

export interface SubjectInput {
  name: string;
  level: LevelCode;
  coefficient: number;
  teacherId: string | null;
}

export interface GradeInput {
  studentId: string;
  subjectId: string;
  term: Term;
  /** Note sur 20, ou null pour une évaluation par observation. */
  value: number | null;
  comment: string;
}

/** Une ligne du tableau de classe : notes par matière, moyenne et rang. */
export interface ReportRow {
  student: Student;
  grades: Record<string, Grade | undefined>;
  average: number | null;
  rank: number | null;
}

export interface ClassReport {
  classId: string;
  className: string;
  term: Term;
  subjects: Subject[];
  rows: ReportRow[];
  evaluation: "note" | "observation";
}

export interface SubjectResult {
  subject: Subject;
  grade: Grade | null;
  teacherName: string | null;
}

export interface TermResult {
  term: Term;
  subjects: SubjectResult[];
  average: number | null;
  rank: number | null;
  classSize: number;
}

export interface StudentReport {
  student: Student;
  className: string;
  terms: TermResult[];
}

export interface Repository {
  // Élèves
  listStudents(): Promise<Student[]>;
  getStudent(id: string): Promise<Student | null>;
  createStudent(input: StudentInput): Promise<Student>;
  updateStudent(id: string, input: StudentInput): Promise<Student>;
  archiveStudent(id: string): Promise<void>;
  restoreStudent(id: string): Promise<void>;
  deleteStudent(id: string): Promise<void>;
  getStudentAccount(studentId: string): Promise<StudentAccount>;

  // Notes & matières
  listSubjects(): Promise<Subject[]>;
  createSubject(input: SubjectInput): Promise<Subject>;
  updateSubject(id: string, input: SubjectInput): Promise<Subject>;
  deleteSubject(id: string): Promise<void>;
  listGrades(): Promise<Grade[]>;
  saveGrade(input: GradeInput, recordedBy: string | null): Promise<Grade>;
  deleteGrade(id: string): Promise<void>;
  getClassReport(classId: string, term: Term): Promise<ClassReport>;
  getStudentReport(studentId: string): Promise<StudentReport | null>;

  // Classes
  listClasses(): Promise<SchoolClass[]>;
  getClass(id: string): Promise<SchoolClass | null>;
  createClass(input: ClassInput): Promise<SchoolClass>;
  updateClass(id: string, input: ClassInput): Promise<SchoolClass>;
  deleteClass(id: string): Promise<void>;

  // Enseignants & personnel
  listTeachers(): Promise<Teacher[]>;

  // Écolage
  listFees(): Promise<FeeStructure[]>;
  updateFee(level: LevelCode, patch: Partial<Omit<FeeStructure, "level">>): Promise<FeeStructure>;
  listCharges(): Promise<ChargeStatus[]>;
  listPayments(): Promise<Payment[]>;
  recordPayment(input: PaymentInput): Promise<Payment>;
  getPayment(id: string): Promise<Payment | null>;

  // Inscriptions
  listInscriptions(): Promise<Inscription[]>;
  createInscription(input: InscriptionRequestInput): Promise<Inscription>;
  validateInscription(id: string, classId: string): Promise<Inscription>;
  markInscriptionIncomplete(id: string, missing: string[]): Promise<Inscription>;
  rejectInscription(id: string, reason: string): Promise<Inscription>;
  admitInscription(id: string): Promise<Student>;

  // Contenu public
  listEvents(): Promise<SchoolEvent[]>;
  createEvent(input: EventInput): Promise<SchoolEvent>;
  updateEvent(id: string, input: EventInput): Promise<SchoolEvent>;
  deleteEvent(id: string): Promise<void>;
  listNews(): Promise<NewsItem[]>;
  listAlbums(): Promise<GalleryAlbum[]>;

  // Contact
  sendContactMessage(input: ContactInput): Promise<ContactMessage>;

  // Comptes demandés depuis le site public
  listAccountRequests(): Promise<AccountRequest[]>;
  createAccountRequest(input: AccountRequestInput): Promise<AccountRequest>;
  validateAccountRequest(id: string): Promise<AccountRequest>;
  activateAccountRequest(id: string): Promise<AccountRequest>;
  cancelAccountRequest(id: string): Promise<AccountRequest>;
  authenticateAccount(email: string, password: string): Promise<AccountLoginResult>;

  // Mots de passe des comptes (administration)
  listManagedAccounts(): Promise<ManagedAccount[]>;
  setAccountPassword(accountId: string, password: string): Promise<void>;
  checkAccountPassword(accountId: string, password: string): Promise<boolean>;

  // Vue d'ensemble
  listAttendance(): Promise<AttendanceRecord[]>;
  listLeaves(): Promise<LeaveRequest[]>;
  getDashboardStats(): Promise<DashboardStats>;
}
