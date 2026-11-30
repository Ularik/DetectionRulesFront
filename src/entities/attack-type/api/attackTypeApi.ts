import { axiosApi } from "@/shared/api";
import type {
  AttackApiResponseTypes,
  AttackTypeCreate,
  AttackTypeDeleteResponse,
  AttackTypeResponse,
  AttackTypeUpdate,
  AttackGroupsParams,
  AttackGroupsResponseSchema,
} from "../model/types";

export async function fetchAttackTypes(): Promise<AttackApiResponseTypes> {
  const res = await axiosApi.get<AttackApiResponseTypes>("/attack-types/");
  return res.data;
}

export async function fetchAttackGroups(params: AttackGroupsParams) {
  const res = await axiosApi.get<AttackGroupsResponseSchema>(
    "/attack-types/attach-group",
    { params },
  );
  return res.data;
}

const attackTypePath = (value: string) => `/attack-types/${encodeURIComponent(value)}`;

/** POST /attack-types/ — добавить тип атаки в справочник движка */
export async function createAttackType(data: AttackTypeCreate) {
  const res = await axiosApi.post<AttackTypeResponse>("/attack-types/", data);
  return res.data;
}

/** PUT /attack-types/{value} — системные типы изменить нельзя (403) */
export async function updateAttackType({ value, data }: { value: string; data: AttackTypeUpdate }) {
  const res = await axiosApi.put<AttackTypeResponse>(attackTypePath(value), data);
  return res.data;
}

/** DELETE /attack-types/{value} — удалить можно только добавленный вручную тип (иначе 403) */
export async function deleteAttackType(value: string) {
  const res = await axiosApi.delete<AttackTypeDeleteResponse>(attackTypePath(value));
  return res.data;
}
