import { pgTable, text } from "drizzle-orm/pg-core";

// État courant de l'école : une seule ligne (id = "main"), JSON complet de SchoolData.
export const schoolState = pgTable("school_state", {
  id: text("id").primaryKey(),
  data: text("data").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Sauvegardes : copie JSON de l'état à un instant donné.
export const backups = pgTable("backups", {
  id: text("id").primaryKey(),
  createdAt: text("created_at").notNull(),
  kind: text("kind", { enum: ["manual", "auto"] }).notNull(),
  label: text("label").notNull(),
  data: text("data").notNull(),
});
