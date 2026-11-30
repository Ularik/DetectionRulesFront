import { axiosApi } from "@/shared/api";
import type {
  MitreSyncResponse,
  MitreTacticsResponse,
  MitreTechnique,
} from "../model/types";

export async function fetchMitreTechniques(): Promise<MitreTechnique[]> {
  const response = await axiosApi.get<MitreTechnique[]>("/mitre/mitre");
  return response.data;
}

export async function fetchMitreTechnique(mitreId: string): Promise<MitreTechnique> {
  const response = await axiosApi.get<MitreTechnique>(
    `/mitre/${encodeURIComponent(mitreId)}`,
  );
  return response.data;
}

export async function syncMitre(): Promise<MitreSyncResponse> {
  const response = await axiosApi.post<MitreSyncResponse>("/mitre/sync-mitre");
  return response.data;
}

/** GET /mitre/tactics — справочник тактик (value, label, technique_count) */
export async function fetchMitreTactics() {
  const response = await axiosApi.get<MitreTacticsResponse>("/mitre/tactics");
  return response.data.items;
}
