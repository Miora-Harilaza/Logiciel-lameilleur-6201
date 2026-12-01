import { useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { client, orpc } from "../lib/api";
import { getSyncStatus, subscribeSync } from "../lib/data";

// Sauvegardes et état de la connexion Turso (page admin « Sauvegarde »).

export const useBackupStatus = () => useQuery(orpc.school.status.queryOptions());
export const useBackups = () => useQuery(orpc.backups.list.queryOptions());
export const useSyncStatus = () => useSyncExternalStore(subscribeSync, getSyncStatus, getSyncStatus);

export function useCreateBackup() {
  const queryClient = useQueryClient();
  return useMutation(
    orpc.backups.create.mutationOptions({
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: orpc.backups.list.queryKey() });
        void queryClient.invalidateQueries({ queryKey: orpc.school.status.queryKey() });
      },
    }),
  );
}

/** Télécharge une sauvegarde au format JSON. */
export async function downloadBackupFile(id: string) {
  const { filename, json } = await client.backups.get({ id });
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
