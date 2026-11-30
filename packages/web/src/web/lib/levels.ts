import type { Level, LevelCode } from "./types";

export interface LevelInfo extends Level {
  shortDescription: string;
  description: string;
  ageRange: string;
  objectives: string[];
  registration: string[];
}

export const LEVELS: LevelInfo[] = [
  {
    code: "JE",
    label: "Jardin d'enfants",
    cycle: "Maternelle",
    ageRange: "2 à 3 ans",
    shortDescription: "Les premiers pas, dans un cadre doux et sécurisant.",
    description:
      "Le jardin d'enfants accueille les tout-petits pour découvrir la vie en groupe à travers le jeu, la musique et la motricité. Les journées alternent activités sensorielles, temps calme et ateliers créatifs.",
    objectives: [
      "Gagner en autonomie (repas, hygiène, habillage)",
      "Développer le langage oral et l'écoute",
      "Explorer les couleurs, les formes et les matières",
      "Apprendre à vivre et jouer avec les autres",
    ],
    registration: [
      "Être âgé de 2 ans révolus à la rentrée",
      "Acte de naissance et carnet de vaccination",
      "Certificat médical d'aptitude",
    ],
  },
  {
    code: "PS",
    label: "Petite section",
    cycle: "Maternelle",
    ageRange: "3 à 4 ans",
    shortDescription: "Découvrir l'école en confiance.",
    description:
      "En petite section, l'enfant apprend les rituels de la classe, enrichit son vocabulaire et commence les premiers apprentissages graphiques et numériques par le jeu.",
    objectives: [
      "S'exprimer par des phrases complètes",
      "Reconnaître et nommer les couleurs et les formes",
      "Compter jusqu'à 10 et associer quantité et chiffre",
      "Développer la motricité fine",
    ],
    registration: [
      "Être âgé de 3 ans révolus à la rentrée",
      "Acte de naissance original ou copie",
      "Carnet de vaccination à jour",
    ],
  },
  {
    code: "MS",
    label: "Moyenne section",
    cycle: "Maternelle",
    ageRange: "4 à 5 ans",
    shortDescription: "Gagner en autonomie et en curiosité.",
    description:
      "La moyenne section consolide le langage et ouvre la voie à la lecture avec les lettres, les syllabes et les histoires. Les enfants construisent aussi leur sens de l'espace et des nombres.",
    objectives: [
      "Reconnaître son prénom et quelques lettres",
      "Raconter une histoire en séquences",
      "Résoudre de petits problèmes de quantité",
      "Coopérer dans un projet collectif",
    ],
    registration: [
      "Être âgé de 4 ans révolus à la rentrée",
      "Acte de naissance et photo d'identité",
      "Carnet de vaccination à jour",
    ],
  },
  {
    code: "GS",
    label: "Grande section",
    cycle: "Maternelle",
    ageRange: "5 à 6 ans",
    shortDescription: "La préparation en douceur au CP.",
    description:
      "La grande section prépare l'entrée au CP : graphisme, écriture des premières lettres, calcul et observation du monde. Les enfants apprennent à se concentrer et à mener un travail jusqu'au bout.",
    objectives: [
      "Lire des mots simples et écrire son prénom",
      "Maîtriser les nombres jusqu'à 30",
      "Observer et décrire le monde vivant",
      "Adopter les règles de vie de l'école primaire",
    ],
    registration: [
      "Être âgé de 5 ans révolus à la rentrée",
      "Acte de naissance et photo d'identité",
      "Certificat médical d'aptitude",
    ],
  },
  {
    code: "CP",
    label: "Cours préparatoire",
    cycle: "Élémentaire",
    ageRange: "6 à 7 ans",
    shortDescription: "Apprendre à lire, écrire et compter.",
    description:
      "Le CP pose les fondations : déchiffrage, écriture cursive, numération et résolution de problèmes simples. Un suivi personnalisé accompagne chaque élève dans ses premiers apprentissages.",
    objectives: [
      "Lire de manière fluide des textes courts",
      "Écrire des phrases en cursive",
      "Maîtriser l'addition et la soustraction jusqu'à 100",
      "Acquérir les bases de la vie citoyenne",
    ],
    registration: [
      "Être âgé de 6 ans révolus à la rentrée",
      "Acte de naissance légalisé",
      "Bulletin ou certificat de la section précédente",
    ],
  },
  {
    code: "CE1",
    label: "Cours élémentaire 1",
    cycle: "Élémentaire",
    ageRange: "7 à 8 ans",
    shortDescription: "Lire pour comprendre, calculer avec aisance.",
    description:
      "Au CE1, les élèves lisent des textes plus longs, développent leur vocabulaire et maîtrisent les quatre opérations de base. Les projets d'expression orale renforcent la confiance.",
    objectives: [
      "Comprendre des textes narratifs variés",
      "Maîtriser les tables de multiplication",
      "Rédiger des textes courts et structurés",
      "Découvrir l'histoire et la géographie locales",
    ],
    registration: [
      "Être âgé de 7 ans révolus à la rentrée",
      "Acte de naissance légalisé",
      "Bulletin scolaire de l'année précédente",
    ],
  },
  {
    code: "CE2",
    label: "Cours élémentaire 2",
    cycle: "Élémentaire",
    ageRange: "8 à 9 ans",
    shortDescription: "Consolider les savoirs fondamentaux.",
    description:
      "Le CE2 consolide la lecture, l'orthographe et le calcul, et introduit des démarches d'observation scientifique. Les élèves gagnent en méthode et en autonomie.",
    objectives: [
      "Maîtriser les règles d'orthographe usuelles",
      "Calculer avec les décimaux simples",
      "Mener une démarche d'observation scientifique",
      "Travailler seul et organiser son cahier",
    ],
    registration: [
      "Être âgé de 8 ans révolus à la rentrée",
      "Acte de naissance légalisé",
      "Bulletin scolaire de l'année précédente",
    ],
  },
  {
    code: "CM1",
    label: "Cours moyen 1",
    cycle: "Élémentaire",
    ageRange: "9 à 10 ans",
    shortDescription: "Approfondir, argumenter, s'ouvrir au monde.",
    description:
      "Au CM1, les élèves approfondissent la grammaire, les fractions et les sciences. Ils apprennent à argumenter et à présenter leurs travaux à l'oral.",
    objectives: [
      "Utiliser les fractions et les nombres décimaux",
      "Rédiger des textes argumentés",
      "Comprendre les grandes périodes de l'histoire",
      "Présenter un exposé à l'oral",
    ],
    registration: [
      "Être âgé de 9 ans révolus à la rentrée",
      "Acte de naissance légalisé",
      "Bulletin scolaire de l'année précédente",
    ],
  },
  {
    code: "CM2",
    label: "Cours moyen 2",
    cycle: "Élémentaire",
    ageRange: "10 à 11 ans",
    shortDescription: "Dernière étape avant le collège.",
    description:
      "Le CM2 finalise le socle commun : maîtrise de la langue, résolution de problèmes complexes et culture générale. Les élèves se préparent à l'entrée au collège avec sérénité.",
    objectives: [
      "Maîtriser le socle commun de connaissances",
      "Résoudre des problèmes en plusieurs étapes",
      "Travailler en équipe sur un projet long",
      "Préparer l'entrée au collège",
    ],
    registration: [
      "Être âgé de 10 ans révolus à la rentrée",
      "Acte de naissance légalisé",
      "Bulletin scolaire de l'année précédente",
    ],
  },
];

export const LEVEL_BY_CODE = Object.fromEntries(LEVELS.map((l) => [l.code, l])) as Record<LevelCode, LevelInfo>;

export function levelLabel(code: LevelCode): string {
  return LEVEL_BY_CODE[code]?.label ?? code;
}

export const LEVEL_OPTIONS = LEVELS.map((l) => ({ value: l.code, label: l.label }));

export const SCHOOL_INFO = {
  name: "LE MEILLEUR",
  address: "Lot IVA 45, Ankadifotsy, Antananarivo 101, Madagascar",
  phone: "+261 34 00 000 00",
  email: "contact@lemeilleur.mg",
  hours: "Lundi au vendredi, 7h30 – 16h30 · Samedi, 8h – 12h",
  director: "Mme Rasoa Andriamanana",
  founded: 1998,
  schoolYear: "2026-2027",
};
