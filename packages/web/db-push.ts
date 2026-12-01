import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL est manquante. Ajoute l'URL PostgreSQL de Neon dans .env.");
}

const sql = neon(databaseUrl);

await sql`
  CREATE TABLE IF NOT EXISTS "school_state" (
    "id" text PRIMARY KEY NOT NULL,
    "data" text NOT NULL,
    "updated_at" text NOT NULL
  )
`;

await sql`
  CREATE TABLE IF NOT EXISTS "backups" (
    "id" text PRIMARY KEY NOT NULL,
    "created_at" text NOT NULL,
    "kind" text NOT NULL,
    "label" text NOT NULL,
    "data" text NOT NULL
  )
`;

console.log("Schéma Neon prêt : school_state et backups.");
