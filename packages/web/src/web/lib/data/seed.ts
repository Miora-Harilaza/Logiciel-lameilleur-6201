import type {
  AttendanceRecord,
  Charge,
  DemoAccount,
  FeeStructure,
  GalleryAlbum,
  Grade,
  Inscription,
  LevelCode,
  NewsItem,
  Parent,
  Payment,
  SchoolClass,
  SchoolData,
  SchoolEvent,
  Student,
  Subject,
  Teacher,
} from "../types";
import { CHARGE_MONTHS } from "../types";

// Données de démonstration réalistes. Remplacées par la base de données lors du branchement réel.

const SCHOOL_YEAR = "2026-2027";
const TODAY = "2026-11-30";
const SEED_VERSION = 2;

function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_F = ["Aina", "Tiana", "Mialy", "Faly", "Nomena", "Hanta", "Lalao", "Voahangy", "Sitraka", "Miora", "Fanja", "Vony", "Haingo", "Noro", "Tsiky", "Zo", "Hasina", "Rindra", "Soa", "Lanto"];
const FIRST_M = ["Tojo", "Andry", "Hery", "Iarivo", "Nirina", "Fenosoa", "Mamy", "Rado", "Fanomezantsoa", "Koloina", "Liva", "Patrick", "Njaka", "Tahina", "Dimby", "Haja", "Mahefa", "Sendra", "Ando", "Tovo"];
const LAST = ["Rakotoarisoa", "Razafindrakoto", "Andriamanana", "Ratsimbazafy", "Rasolofo", "Randrianasolo", "Ramanantsoa", "Rabemananjara", "Ravelonjatovo", "Raharimanana", "Rabarison", "Ravololoniaina", "Razanamahefa", "Rakotomalala", "Randriamampionona", "Ramarokoto", "Rasoanaivo", "Raveloson", "Rajaonarivelo", "Ratovoarivony"];
const PROFESSIONS = ["Commerçant", "Enseignant", "Médecin", "Ingénieur", "Infirmière", "Agriculteur", "Chauffeur", "Comptable", "Artisan", "Fonctionnaire"];
const ADDRESSES = ["Ankadifotsy", "Analakely", "Ambohijatovo", "Ankorondrano", "Andravoahangy", "Ivandry", "Tanjombato", "Ambatobe"];
const COLORS = ["#2563EB", "#172554", "#FBBF24", "#0EA5E9", "#16A34A", "#DB2777", "#7C3AED", "#EA580C"];
const CLASS_LEVELS: LevelCode[] = ["JE", "PS", "MS", "GS", "CP", "CE1", "CE2", "CM1", "CM2"];
const PER_LEVEL: Record<LevelCode, number> = { JE: 14, PS: 18, MS: 18, GS: 19, CP: 20, CE1: 19, CE2: 18, CM1: 17, CM2: 16 };

const FEE_TABLE: FeeStructure[] = [
  { level: "JE", registrationFee: 50000, monthlyFee: 60000 },
  { level: "PS", registrationFee: 50000, monthlyFee: 70000 },
  { level: "MS", registrationFee: 50000, monthlyFee: 70000 },
  { level: "GS", registrationFee: 50000, monthlyFee: 70000 },
  { level: "CP", registrationFee: 60000, monthlyFee: 85000 },
  { level: "CE1", registrationFee: 60000, monthlyFee: 85000 },
  { level: "CE2", registrationFee: 60000, monthlyFee: 85000 },
  { level: "CM1", registrationFee: 60000, monthlyFee: 90000 },
  { level: "CM2", registrationFee: 60000, monthlyFee: 90000 },
];

export function monthDate(index: number): string {
  // index 0 = septembre 2026 ... 9 = juin 2027
  const monthNumber = ((8 + index) % 12) + 1;
  const year = index <= 3 ? 2026 : 2027;
  return `${year}-${String(monthNumber).padStart(2, "0")}-05`;
}

export function buildSeed(): SchoolData {
  const rnd = mulberry32(20260930);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
  const between = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));

  // ---- Teachers & staff ----
  const teachers: Teacher[] = [
    { id: "t1", matricule: "PER-001", firstName: "Voahirana", lastName: "Rasoanirina", type: "enseignant", role: "Enseignante de jardin d'enfants", subject: "Éveil et motricité", phone: "+261 34 11 001 01", email: "v.rasoanirina@lemeilleur.mg", hireDate: "2014-09-01" },
    { id: "t2", matricule: "PER-002", firstName: "Lalaina", lastName: "Razafimahefa", type: "enseignant", role: "Enseignante de petite section", subject: "Langage et graphisme", phone: "+261 34 11 001 02", email: "l.razafimahefa@lemeilleur.mg", hireDate: "2016-09-01" },
    { id: "t3", matricule: "PER-003", firstName: "Tovo", lastName: "Andrianina", type: "enseignant", role: "Enseignant de moyenne section", subject: "Mathématiques", phone: "+261 34 11 001 03", email: "t.andrianina@lemeilleur.mg", hireDate: "2012-09-01" },
    { id: "t4", matricule: "PER-004", firstName: "Hajanirina", lastName: "Ramiandrisoa", type: "enseignant", role: "Enseignante de grande section", subject: "Lecture et écriture", phone: "+261 34 11 001 04", email: "h.ramiandrisoa@lemeilleur.mg", hireDate: "2018-09-01" },
    { id: "t5", matricule: "PER-005", firstName: "Mamisoa", lastName: "Rakotonirina", type: "enseignant", role: "Enseignante de CP", subject: "Français et lecture", phone: "+261 34 11 001 05", email: "m.rakotonirina@lemeilleur.mg", hireDate: "2011-09-01" },
    { id: "t6", matricule: "PER-006", firstName: "Andry", lastName: "Ravaoarisoa", type: "enseignant", role: "Enseignant de CE1", subject: "Mathématiques", phone: "+261 34 11 001 06", email: "a.ravaoarisoa@lemeilleur.mg", hireDate: "2015-09-01" },
    { id: "t7", matricule: "PER-007", firstName: "Nantenaina", lastName: "Rabary", type: "enseignant", role: "Enseignant de CE2", subject: "Sciences et histoire", phone: "+261 34 11 001 07", email: "n.rabary@lemeilleur.mg", hireDate: "2019-09-01" },
    { id: "t8", matricule: "PER-008", firstName: "Sahondra", lastName: "Rakotobe", type: "enseignant", role: "Enseignante de CM1", subject: "Français et anglais", phone: "+261 34 11 001 08", email: "s.rakotobe@lemeilleur.mg", hireDate: "2013-09-01" },
    { id: "t9", matricule: "PER-009", firstName: "Fenosoa", lastName: "Andrianjaka", type: "enseignant", role: "Enseignant de CM2", subject: "Mathématiques et éducation civique", phone: "+261 34 11 001 09", email: "f.andrianjaka@lemeilleur.mg", hireDate: "2010-09-01" },
    { id: "t10", matricule: "PER-010", firstName: "Hanitra", lastName: "Razafy", type: "enseignant", role: "Enseignante d'éducation physique", subject: "Sport et motricité", phone: "+261 34 11 001 10", email: "h.razafy@lemeilleur.mg", hireDate: "2017-09-01" },
    { id: "s1", matricule: "ADM-001", firstName: "Rasoa", lastName: "Andriamanana", type: "administratif", role: "Directrice", subject: "—", phone: "+261 34 11 002 01", email: "direction@lemeilleur.mg", hireDate: "2005-01-10" },
    { id: "s2", matricule: "ADM-002", firstName: "Haja", lastName: "Rakotondrabe", type: "administratif", role: "Administrateur système", subject: "—", phone: "+261 34 11 002 02", email: "admin@lemeilleur.mg", hireDate: "2019-03-04" },
    { id: "s3", matricule: "ADM-003", firstName: "Miora", lastName: "Razanadrasoa", type: "administratif", role: "Secrétaire d'accueil", subject: "—", phone: "+261 34 11 002 03", email: "secretariat@lemeilleur.mg", hireDate: "2021-09-15" },
    { id: "s4", matricule: "ADM-004", firstName: "Tahiry", lastName: "Ramilison", type: "administratif", role: "Comptable", subject: "—", phone: "+261 34 11 002 04", email: "comptabilite@lemeilleur.mg", hireDate: "2017-02-01" },
    { id: "s5", matricule: "ADM-005", firstName: "Solofo", lastName: "Rabemanantsoa", type: "administratif", role: "Responsable des ressources humaines", subject: "—", phone: "+261 34 11 002 05", email: "rh@lemeilleur.mg", hireDate: "2020-06-01" },
  ];

  // ---- Classes (one per level, plus a second CE1 & CP section for realism) ----
  const classes: SchoolClass[] = [
    { id: "c-je", name: "Jardin A", level: "JE", teacherId: "t1", capacity: 18, room: "Salle 1 · Rez-de-chaussée", schoolYear: SCHOOL_YEAR },
    { id: "c-ps", name: "Petite section A", level: "PS", teacherId: "t2", capacity: 22, room: "Salle 2 · Rez-de-chaussée", schoolYear: SCHOOL_YEAR },
    { id: "c-ms", name: "Moyenne section A", level: "MS", teacherId: "t3", capacity: 22, room: "Salle 3 · Rez-de-chaussée", schoolYear: SCHOOL_YEAR },
    { id: "c-gs", name: "Grande section A", level: "GS", teacherId: "t4", capacity: 24, room: "Salle 4 · Rez-de-chaussée", schoolYear: SCHOOL_YEAR },
    { id: "c-cp", name: "CP A", level: "CP", teacherId: "t5", capacity: 25, room: "Salle 5 · 1er étage", schoolYear: SCHOOL_YEAR },
    { id: "c-ce1", name: "CE1 A", level: "CE1", teacherId: "t6", capacity: 25, room: "Salle 6 · 1er étage", schoolYear: SCHOOL_YEAR },
    { id: "c-ce2", name: "CE2 A", level: "CE2", teacherId: "t7", capacity: 25, room: "Salle 7 · 1er étage", schoolYear: SCHOOL_YEAR },
    { id: "c-cm1", name: "CM1 A", level: "CM1", teacherId: "t8", capacity: 25, room: "Salle 8 · 2e étage", schoolYear: SCHOOL_YEAR },
    { id: "c-cm2", name: "CM2 A", level: "CM2", teacherId: "t9", capacity: 25, room: "Salle 9 · 2e étage", schoolYear: SCHOOL_YEAR },
  ];

  // ---- Students ----
  const students: Student[] = [];
  let matricule = 1;
  const sharedFamily: Parent[][] = [];

  CLASS_LEVELS.forEach((level, levelIndex) => {
    const classId = classes.find((c) => c.level === level)!.id;
    for (let i = 0; i < PER_LEVEL[level]; i++) {
      const gender = rnd() < 0.5 ? "F" : "M";
      const firstName = gender === "F" ? pick(FIRST_F) : pick(FIRST_M);
      const lastName = pick(LAST);
      const ageYears = 2 + levelIndex;
      const birth = new Date(2026 - ageYears - 1, between(0, 11), between(1, 27));
      const birthDate = `${birth.getFullYear()}-${String(birth.getMonth() + 1).padStart(2, "0")}-${String(birth.getDate()).padStart(2, "0")}`;

      // Premiers élèves : une même famille (fratrie) pour la démo parent.
      let parents: Parent[];
      if (matricule <= 2) {
        if (!sharedFamily[0]) {
          sharedFamily[0] = [
            { id: "p-f1", name: "Hery Razafindrakoto", relation: "Père", phone: "+261 32 11 223 44", email: "hery.razafindrakoto@mail.mg", profession: "Ingénieur" },
            { id: "p-f2", name: "Ando Razafindrakoto", relation: "Mère", phone: "+261 33 45 678 90", email: "ando.razafindrakoto@mail.mg", profession: "Médecin" },
          ];
        }
        parents = sharedFamily[0].map((p) => ({ ...p }));
      } else {
        const fatherFirst = pick(FIRST_M);
        const motherFirst = pick(FIRST_F);
        parents = [
          { id: `p-${matricule}-a`, name: `${fatherFirst} ${lastName}`, relation: "Père", phone: `+261 32 ${between(10, 99)} ${between(100, 999)} ${between(10, 99)}`, email: `${fatherFirst.toLowerCase()}.${lastName.toLowerCase()}@mail.mg`, profession: pick(PROFESSIONS) },
          { id: `p-${matricule}-b`, name: `${motherFirst} ${lastName}`, relation: "Mère", phone: `+261 34 ${between(10, 99)} ${between(100, 999)} ${between(10, 99)}`, email: `${motherFirst.toLowerCase()}.${lastName.toLowerCase()}@mail.mg`, profession: pick(PROFESSIONS) },
        ];
        if (rnd() < 0.15) parents = [parents[1]];
      }

      const student: Student = {
        id: `e${matricule}`,
        matricule: `LM-2026-${String(matricule).padStart(4, "0")}`,
        firstName,
        lastName: matricule <= 2 ? "Razafindrakoto" : lastName,
        gender,
        birthDate,
        classId,
        status: "actif",
        address: `Lot ${between(10, 399)} ${pick(ADDRESSES)}, Antananarivo`,
        medicalNotes: rnd() < 0.1 ? "Allergie à l'arachide — trousse d'urgence en classe." : "",
        photoColor: pick(COLORS),
        enrolledAt: `2026-09-${String(between(1, 28)).padStart(2, "0")}`,
        schoolYear: SCHOOL_YEAR,
        reductionPercent: rnd() < 0.12 ? 20 : 0,
        exempt: false,
        parents,
        emergencyContacts: [
          { name: pick(FIRST_F) + " " + pick(LAST), relation: "Grand-mère", phone: `+261 34 ${between(10, 99)} ${between(100, 999)} ${between(10, 99)}` },
        ],
        documents: [
          { id: `d${matricule}-1`, name: "Acte de naissance.pdf", addedAt: "2026-08-20" },
          { id: `d${matricule}-2`, name: "Carnet de vaccination.pdf", addedAt: "2026-08-20" },
        ],
      };
      students.push(student);
      matricule++;
    }
  });

  // Un élève exempté et un élève archivé pour la démonstration.
  students[students.length - 1].exempt = true;
  students[students.length - 2].status = "archivé";
  students[students.length - 2].archivedAt = "2026-07-15";

  // ---- Fee charges per student ----
  const charges: Charge[] = [];
  const feeFor = (level: LevelCode) => FEE_TABLE.find((f) => f.level === level)!;
  const classLevel = (classId: string | null) => classes.find((c) => c.id === classId)?.level ?? "JE";

  students.forEach((s) => {
    const fee = feeFor(classLevel(s.classId));
    const factor = s.exempt ? 0 : 1 - s.reductionPercent / 100;
    charges.push({
      id: `ch-${s.id}-ins`,
      studentId: s.id,
      schoolYear: SCHOOL_YEAR,
      kind: "inscription",
      label: "Frais d'inscription",
      dueDate: "2026-09-01",
      amountDue: Math.round(fee.registrationFee * factor),
    });
    CHARGE_MONTHS.forEach((month, idx) => {
      charges.push({
        id: `ch-${s.id}-m${idx}`,
        studentId: s.id,
        schoolYear: SCHOOL_YEAR,
        kind: "mensualité",
        label: `Mensualité ${month}`,
        dueDate: monthDate(idx),
        amountDue: Math.round(fee.monthlyFee * factor),
      });
    });
  });

  // ---- Payments: most families are up to date, some partial, some late ----
  const payments: Payment[] = [];
  let receiptSeq = 0;
  const cashiers = ["Tahiry Ramilison", "Tahiry Ramilison"];
  const methods: Payment["method"][] = ["Espèces", "Espèces", "Mobile money", "Mobile money", "Virement", "Chèque"];
  const addPayment = (chargeId: string, studentId: string, amount: number, paidAt: string) => {
    receiptSeq++;
    payments.push({
      id: `pay-${receiptSeq}`,
      receiptNumber: `REC-2026-${String(receiptSeq).padStart(4, "0")}`,
      studentId,
      chargeId,
      amount,
      method: pick(methods),
      paidAt,
      cashier: pick(cashiers),
    });
  };

  students.forEach((s, si) => {
    const own = charges.filter((c) => c.studentId === s.id);
    const profile = si % 9; // 0-4 à jour, 5-6 partiel, 7-8 en retard
    own.forEach((c, idx) => {
      if (c.dueDate > TODAY) return;
      // Rien payé pour les familles en retard sur les mois récents.
      if (profile >= 7 && idx >= 6) return;
      if (profile >= 5 && idx === 4) {
        addPayment(c.id, s.id, Math.round(c.amountDue / 2), `${c.dueDate.slice(0, 8)}${String(between(10, 28))}`);
        return;
      }
      if (profile === 6 && idx === 5) return;
      if (rnd() < 0.04 && idx > 2) return;
      addPayment(c.id, s.id, c.amountDue, `${c.dueDate.slice(0, 8)}${String(between(5, 28))}`);
    });
  });

  // ---- Attendance today ----
  const attendance: AttendanceRecord[] = students
    .filter((s) => s.status === "actif")
    .map((s) => {
      const r = rnd();
      const status: AttendanceRecord["status"] = r < 0.88 ? "present" : r < 0.95 ? "absent" : "retard";
      return { id: `att-${s.id}`, studentId: s.id, date: TODAY, status };
    });

  // ---- Inscriptions ----
  const inscriptions: Inscription[] = [
    { id: "i1", reference: "INS-2026-031", childFirstName: "Mialy", childLastName: "Rakotonirina", birthDate: "2022-04-12", requestedLevel: "PS", parentName: "Jean Rakotonirina", parentPhone: "+261 34 22 333 44", parentEmail: "jean.rakotonirina@mail.mg", message: "Nous souhaitons une place pour la rentrée de janvier si possible.", status: "en_attente", missingDocuments: [], assignedClassId: null, rejectionReason: "", studentId: null, submittedAt: "2026-11-27T09:12:00" },
    { id: "i2", reference: "INS-2026-032", childFirstName: "Haingo", childLastName: "Andrianaivo", birthDate: "2020-10-03", requestedLevel: "JE", parentName: "Vololona Andrianaivo", parentPhone: "+261 32 55 667 78", parentEmail: "vololona.a@mail.mg", message: "", status: "incomplet", missingDocuments: ["Certificat médical", "Photo d'identité"], assignedClassId: null, rejectionReason: "", studentId: null, submittedAt: "2026-11-25T15:40:00" },
    { id: "i3", reference: "INS-2026-033", childFirstName: "Noro", childLastName: "Ramamonjy", birthDate: "2018-07-21", requestedLevel: "CE1", parentName: "Patrick Ramamonjy", parentPhone: "+261 33 77 889 90", parentEmail: "p.ramamonjy@mail.mg", message: "Déménagement depuis Toamasina, bulletin joint par courriel.", status: "validée", missingDocuments: [], assignedClassId: "c-ce1", rejectionReason: "", studentId: null, submittedAt: "2026-11-20T10:05:00" },
    { id: "i4", reference: "INS-2026-034", childFirstName: "Tsiky", childLastName: "Razafimandimby", birthDate: "2021-01-30", requestedLevel: "MS", parentName: "Claudine Razafimandimby", parentPhone: "+261 34 99 112 23", parentEmail: "claudine.r@mail.mg", message: "", status: "en_attente", missingDocuments: [], assignedClassId: null, rejectionReason: "", studentId: null, submittedAt: "2026-11-29T08:20:00" },
    { id: "i5", reference: "INS-2026-028", childFirstName: "Zo", childLastName: "Raharinjanahary", birthDate: "2019-05-17", requestedLevel: "CP", parentName: "Eric Raharinjanahary", parentPhone: "+261 32 40 500 60", parentEmail: "eric.rahar@mail.mg", message: "", status: "rejetée", missingDocuments: [], assignedClassId: null, rejectionReason: "Classe complète pour l'année 2026-2027. Liste d'attente ouverte.", studentId: null, submittedAt: "2026-11-02T11:00:00" },
    { id: "i6", reference: "INS-2026-027", childFirstName: "Sitraka", childLastName: "Ranaivoson", birthDate: "2020-03-08", requestedLevel: "PS", parentName: "Nirina Ranaivoson", parentPhone: "+261 34 12 345 67", parentEmail: "nirina.ranaivoson@mail.mg", message: "", status: "admise", missingDocuments: [], assignedClassId: "c-ps", rejectionReason: "", studentId: null, submittedAt: "2026-10-28T14:30:00" },
  ];

  // Dossier élève créé à partir de l'inscription admise (i6).
  const admittedId = `e${matricule}`;
  const ranaivoson: Student = {
    id: admittedId,
    matricule: `LM-2026-${String(matricule).padStart(4, "0")}`,
    firstName: "Sitraka",
    lastName: "Ranaivoson",
    gender: "M",
    birthDate: "2020-03-08",
    classId: "c-ps",
    status: "actif",
    address: "Lot 78 Ambohijatovo, Antananarivo",
    medicalNotes: "",
    photoColor: "#0EA5E9",
    enrolledAt: "2026-10-28",
    schoolYear: SCHOOL_YEAR,
    reductionPercent: 0,
    exempt: false,
    parents: [{ id: "p-r1", name: "Nirina Ranaivoson", relation: "Mère", phone: "+261 34 12 345 67", email: "nirina.ranaivoson@mail.mg", profession: "Infirmière" }],
    emergencyContacts: [{ name: "Lalao Ranaivoson", relation: "Tante", phone: "+261 32 88 111 22" }],
    documents: [{ id: `d${matricule}-1`, name: "Acte de naissance.pdf", addedAt: "2026-10-28" }],
  };
  students.push(ranaivoson);
  inscriptions[5].studentId = ranaivoson.id;
  const fee = feeFor("PS");
  charges.push({ id: `ch-${ranaivoson.id}-ins`, studentId: ranaivoson.id, schoolYear: SCHOOL_YEAR, kind: "inscription", label: "Frais d'inscription", dueDate: "2026-10-28", amountDue: fee.registrationFee });
  CHARGE_MONTHS.forEach((month, idx) => {
    charges.push({ id: `ch-${ranaivoson.id}-m${idx}`, studentId: ranaivoson.id, schoolYear: SCHOOL_YEAR, kind: "mensualité", label: `Mensualité ${month}`, dueDate: monthDate(idx), amountDue: fee.monthlyFee });
  });
  addPayment(`ch-${ranaivoson.id}-ins`, ranaivoson.id, fee.registrationFee, "2026-10-28");
  addPayment(`ch-${ranaivoson.id}-m0`, ranaivoson.id, fee.monthlyFee, "2026-10-29");

  // ---- Events, news, gallery ----
  const events: SchoolEvent[] = [
    { id: "ev1", title: "Réunion des parents — 1er trimestre", date: "2026-12-04", time: "17h00", category: "Cérémonie & réunion", location: "Grande salle", description: "Bilan du premier trimestre, présentation des projets et échanges avec les enseignants." },
    { id: "ev2", title: "Fête de Noël", date: "2026-12-12", time: "09h30", category: "Fête scolaire", location: "Cour de l'école", description: "Spectacle des élèves, chants et distribution des cadeaux. Ouvert aux familles." },
    { id: "ev3", title: "Sortie pédagogique au Jardin botanique", date: "2026-12-18", time: "07h45", category: "Sortie pédagogique", location: "Jardin botanique de Tsimbazaza", description: "Découverte de la flore malgache pour les classes de GS au CE2. Autorisation parentale obligatoire." },
    { id: "ev4", title: "Journée culturelle de la francophonie", date: "2027-03-20", time: "08h00", category: "Journée culturelle", location: "École entière", description: "Ateliers de cuisine, contes et expositions autour de la diversité culturelle." },
    { id: "ev5", title: "Rencontres sportives inter-écoles", date: "2027-02-06", time: "08h00", category: "Activité sportive", location: "Stade municipal", description: "Athlétisme, relais et jeux collectifs pour les classes élémentaires." },
    { id: "ev6", title: "Fête de fin d'année", date: "2027-06-19", time: "10h00", category: "Fête scolaire", location: "Cour de l'école", description: "Remise des diplômes CM2 et spectacle de fin d'année." },
  ];

  const news: NewsItem[] = [
    { id: "n1", title: "Ouverture des inscriptions pour l'année 2027-2028", date: "2026-11-24", category: "Annonce", important: true, body: "Les demandes d'inscription pour la rentrée 2027-2028 sont ouvertes. Les places sont limitées dans chaque niveau. Déposez votre demande en ligne ou au secrétariat." },
    { id: "n2", title: "Bilan du premier trimestre", date: "2026-11-18", category: "Information", important: false, body: "Les enseignants ont transmis les premières observations pédagogiques. Les bulletins seront disponibles lors de la réunion du 4 décembre." },
    { id: "n3", title: "Communiqué : fermeture exceptionnelle du samedi 5 décembre", date: "2026-11-12", category: "Communiqué", important: true, body: "L'école sera fermée le samedi 5 décembre pour travaux de réfection de la toiture. Les cours reprendront normalement le lundi 7 décembre." },
    { id: "n4", title: "Nouvelle bibliothèque pour les petits", date: "2026-11-05", category: "Information", important: false, body: "Un coin lecture rénové accueille désormais les élèves de jardin d'enfants et de petite section, avec plus de 300 albums." },
    { id: "n5", title: "Collecte de fournitures scolaires", date: "2026-10-30", category: "Annonce", important: false, body: "Merci à toutes les familles pour les cahiers et crayons déposés à l'accueil. Ils seront remis aux élèves en difficulté." },
  ];

  const albums: GalleryAlbum[] = [
    {
      id: "al2026",
      title: "Rentrée 2026-2027",
      schoolYear: "2026-2027",
      photos: [
        { id: "p1", src: "/images/hero-classe.jpg", caption: "Atelier peinture en grande section" },
        { id: "p2", src: "/images/classe-science.jpg", caption: "Observation des plantes en CP" },
        { id: "p3", src: "/images/bibliotheque.jpg", caption: "Le nouveau coin lecture" },
      ],
    },
    {
      id: "al2025",
      title: "Année 2025-2026",
      schoolYear: "2025-2026",
      photos: [
        { id: "p4", src: "/images/fete-scolaire.jpg", caption: "Fête de fin d'année" },
        { id: "p5", src: "/images/recreation.jpg", caption: "Récréation dans la cour" },
        { id: "p6", src: "/images/hero-classe.jpg", caption: "Ateliers créatifs" },
      ],
    },
  ];

  const leaves = [
    { id: "l1", employeeName: "Lalaina Razafimahefa", type: "Congé annuel", startDate: "2026-12-21", endDate: "2026-12-31", status: "en_attente" as const },
    { id: "l2", employeeName: "Hanitra Razafy", type: "Congé maladie", startDate: "2026-12-02", endDate: "2026-12-03", status: "en_attente" as const },
    { id: "l3", employeeName: "Tovo Andrianina", type: "Congé exceptionnel", startDate: "2026-12-14", endDate: "2026-12-14", status: "en_attente" as const },
  ];

  // ---- Matières & notes (trimestre 1) ----
  const OBSERVATION_LEVELS: LevelCode[] = ["JE", "PS", "MS", "GS"];
  const OBSERVATION_SUBJECTS = ["Langage oral et écrit", "Motricité et graphisme", "Découverte du monde"];
  const ELEMENTARY_SUBJECTS: { name: string; coefficient: number }[] = [
    { name: "Français", coefficient: 4 },
    { name: "Mathématiques", coefficient: 4 },
    { name: "Sciences et histoire-géographie", coefficient: 2 },
    { name: "Anglais", coefficient: 1 },
    { name: "Éducation physique et sportive", coefficient: 1 },
  ];
  const subjects: Subject[] = [];
  CLASS_LEVELS.forEach((level) => {
    const classTeacherId = classes.find((c) => c.level === level)?.teacherId ?? null;
    if (OBSERVATION_LEVELS.includes(level)) {
      OBSERVATION_SUBJECTS.forEach((name, i) =>
        subjects.push({ id: `sub-${level}-${i + 1}`, name, level, coefficient: 1, teacherId: classTeacherId, evaluation: "observation" }),
      );
      return;
    }
    ELEMENTARY_SUBJECTS.forEach((item, i) =>
      subjects.push({
        id: `sub-${level}-${i + 1}`,
        name: item.name,
        level,
        coefficient: item.coefficient,
        teacherId: item.name.startsWith("Éducation physique") ? "t10" : classTeacherId,
        evaluation: "note",
      }),
    );
  });

  const OBSERVATIONS = [
    "Participe avec plaisir aux activités proposées.",
    "Progresse régulièrement, à encourager.",
    "Bonne concentration pendant les ateliers.",
    "Doit gagner en autonomie, mais s'investit bien.",
    "Enthousiaste et curieux, très bon esprit d'équipe.",
    "Attention à poursuivre les efforts en classe.",
  ];
  const appreciation = (value: number) => {
    if (value >= 16) return "Très bon travail, continuez ainsi.";
    if (value >= 12) return "Bon travail, des progrès réguliers.";
    if (value >= 8) return "Travail satisfaisant, à consolider.";
    return "Fragile, un accompagnement personnalisé est nécessaire.";
  };
  const grades: Grade[] = [];
  students
    .filter((s) => s.status === "actif" && s.classId)
    .forEach((s) => {
      const level = classes.find((c) => c.id === s.classId)?.level;
      subjects
        .filter((sub) => sub.level === level)
        .forEach((sub) => {
          const isObservation = sub.evaluation === "observation";
          const value = isObservation ? null : Math.min(19.5, Math.round((4 + rnd() * 16) * 2) / 2);
          grades.push({
            id: `g-${s.id}-${sub.id}-1`,
            studentId: s.id,
            subjectId: sub.id,
            term: 1,
            value,
            comment: isObservation ? OBSERVATIONS[Math.floor(rnd() * OBSERVATIONS.length)] : appreciation(value ?? 0),
            teacherId: sub.teacherId,
            recordedAt: "2026-11-25T10:00:00",
          });
        });
    });

  const activity = [
    { id: "a1", at: "2026-11-30T08:02:00", text: "Paiement de 85 000 Ar reçu pour Mialy Rakotonirina", kind: "paiement" as const },
    { id: "a2", at: "2026-11-29T08:20:00", text: "Nouvelle demande d'inscription : Tsiky Razafimandimby (MS)", kind: "inscription" as const },
    { id: "a3", at: "2026-11-27T09:12:00", text: "Nouvelle demande d'inscription : Mialy Rakotonirina (PS)", kind: "inscription" as const },
    { id: "a4", at: "2026-11-24T16:45:00", text: "Annonce publiée : ouverture des inscriptions 2027-2028", kind: "annonce" as const },
    { id: "a5", at: "2026-11-20T10:30:00", text: "Inscription validée : Noro Ramamonjy en CE1 A", kind: "inscription" as const },
    { id: "a6", at: "2026-11-18T14:10:00", text: "Classe CM2 A : effectif mis à jour", kind: "classe" as const },
  ];

  return {
    version: SEED_VERSION,
    schoolYear: SCHOOL_YEAR,
    classes,
    students,
    teachers,
    fees: FEE_TABLE,
    charges,
    payments,
    inscriptions,
    events,
    news,
    albums,
    attendance,
    leaves,
    activity,
    subjects,
    grades,
    receiptSeq,
    inscriptionSeq: 35,
    matriculeSeq: matricule,
  };
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { id: "u-admin", role: "admin", name: "Haja Rakotondrabe", title: "Administrateur" },
  { id: "u-directeur", role: "directeur", name: "Rasoa Andriamanana", title: "Directrice" },
  { id: "u-rh", role: "rh", name: "Solofo Rabemanantsoa", title: "Responsable RH" },
  { id: "u-comptable", role: "comptable", name: "Tahiry Ramilison", title: "Comptable" },
  { id: "u-enseignant", role: "enseignant", name: "Voahirana Rasoanirina", title: "Enseignante · Jardin A" },
  { id: "u-secretaire", role: "secretaire", name: "Miora Razanadrasoa", title: "Secrétaire d'accueil" },
  { id: "u-parent", role: "parent", name: "Hery Razafindrakoto", title: "Parent de 2 enfants", childrenIds: ["e1", "e2"] },
];

export { SCHOOL_YEAR, TODAY };
