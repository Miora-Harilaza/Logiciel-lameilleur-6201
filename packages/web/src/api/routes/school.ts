import { z } from "zod";
import { and, desc, eq, gte } from "drizzle-orm";
import { base } from "../__core/app.js";
import { db } from "../database/index.js";
import * as schema from "../database/schema.js";

const STATE_ID = "main";
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_STATE_CHARS = 5_000_000;

// Sauvegarde automatique : au premier accès d'une journée, on copie l'état courant
// dans les sauvegardes (kind = "auto") si aucune sauvegarde auto n'a été faite depuis 24 h.
async function ensureDailyAutoBackup(now: Date) {
  const current = await db.select().from(schema.schoolState).where(eq(schema.schoolState.id, STATE_ID)).limit(1);
  if (!current[0]) return;
  const since = new Date(now.getTime() - DAY_MS).toISOString();
  const recent = await db
    .select({ id: schema.backups.id })
    .from(schema.backups)
    .where(and(eq(schema.backups.kind, "auto"), gte(schema.backups.createdAt, since)))
    .limit(1);
  if (recent[0]) return;
  await db.insert(schema.backups).values({
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
    kind: "auto",
    label: "Sauvegarde automatique quotidienne",
    data: current[0].data,
  });
}

export const school = {
  // Renvoie l'état complet (JSON) ou null si la base est vide.
  getState: base.handler(async () => {
    const now = new Date();
    const rows = await db.select().from(schema.schoolState).where(eq(schema.schoolState.id, STATE_ID)).limit(1);
    await ensureDailyAutoBackup(now);
    return { data: rows[0]?.data ?? null, updatedAt: rows[0]?.updatedAt ?? null };
  }),

  // Remplace l'état complet. Le client envoie le SchoolData sérialisé.
  saveState: base
    .input(z.object({ data: z.string().min(2).max(MAX_STATE_CHARS) }))
    .handler(async ({ input }) => {
      const parsed = JSON.parse(input.data) as { version?: unknown };
      if (typeof parsed.version !== "number") throw new Error("Données invalides : version manquante.");
      const updatedAt = new Date().toISOString();
      await db
        .insert(schema.schoolState)
        .values({ id: STATE_ID, data: input.data, updatedAt })
        .onConflictDoUpdate({ target: schema.schoolState.id, set: { data: input.data, updatedAt } });
      return { updatedAt };
    }),

  // État de la connexion PostgreSQL et des sauvegardes (sans exposer l'identifiant ni le jeton).
  status: base.handler(async () => {
    const url = process.env.DATABASE_URL ?? "";
    let connected = true;
    let error: string | null = null;
    try {
      await db.select({ id: schema.schoolState.id }).from(schema.schoolState).limit(1);
    } catch (e) {
      connected = false;
      error = e instanceof Error ? e.message : "Erreur inconnue";
    }
    const last = await db
      .select({ createdAt: schema.backups.createdAt, kind: schema.backups.kind })
      .from(schema.backups)
      .orderBy(desc(schema.backups.createdAt))
      .limit(1)
      .catch(() => []);
    const lastAuto = await db
      .select({ createdAt: schema.backups.createdAt })
      .from(schema.backups)
      .where(eq(schema.backups.kind, "auto"))
      .orderBy(desc(schema.backups.createdAt))
      .limit(1)
      .catch(() => []);
    return {
      connected,
      error,
      host: url ? new URL(url).host : null,
      lastBackupAt: last[0]?.createdAt ?? null,
      lastAutoBackupAt: lastAuto[0]?.createdAt ?? null,
    };
  }),
};
