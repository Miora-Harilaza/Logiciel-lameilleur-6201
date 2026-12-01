import { client } from "../api";

// Synchronisation avec Turso : chaque modification envoie l'état complet au serveur.
// Une seule requête part à la fois ; si une modification arrive pendant l'envoi,
// seule la plus récente est envoyée ensuite. En cas d'échec, nouvel essai toutes les 3 s.

export interface SyncStatus {
  state: "idle" | "saving" | "saved" | "error";
  lastSavedAt: string | null;
  error: string | null;
}

let status: SyncStatus = { state: "idle", lastSavedAt: null, error: null };
const listeners = new Set<() => void>();
let inFlight = false;
let pending: string | null = null;

function update(next: Partial<SyncStatus>) {
  status = { ...status, ...next };
  listeners.forEach((l) => l());
}

export function getSyncStatus(): SyncStatus {
  return status;
}

export function subscribeSync(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function hasUnsavedChanges() {
  return inFlight || pending !== null;
}

export function queueSave(json: string) {
  pending = json;
  if (!inFlight) void flush();
}

async function flush() {
  inFlight = true;
  while (pending !== null) {
    const body = pending;
    pending = null;
    update({ state: "saving", error: null });
    try {
      const { updatedAt } = await client.school.saveState({ data: body });
      update({ state: "saved", lastSavedAt: updatedAt, error: null });
    } catch (e) {
      update({ state: "error", error: e instanceof Error ? e.message : "Erreur de synchronisation" });
      await new Promise((resolve) => setTimeout(resolve, 3000));
      pending = pending ?? body;
    }
  }
  inFlight = false;
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (event) => {
    if (hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
}
