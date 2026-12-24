import { axiosClient } from "@/lib/axios";

export interface OwnerIntegrationKeyMeta {
  hasKey: boolean;
  keyPrefix: string | null;
  isActive: boolean;
  createdAt: string | null;
  rotatedAt: string | null;
  lastUsedAt: string | null;
}

export interface RegenerateOwnerIntegrationKeyResponse {
  apiKey: string;
  meta: OwnerIntegrationKeyMeta;
}

export interface OwnerIntegrationOwnerAccount {
  id: string;
  username: string;
  name: string | null;
}

export interface ListOwnerIntegrationOwnersResponse {
  items: OwnerIntegrationOwnerAccount[];
}

export async function listOwnerIntegrationOwners(): Promise<ListOwnerIntegrationOwnersResponse> {
  const { data } = await axiosClient.get<ListOwnerIntegrationOwnersResponse>(
    "/api/owner/owners",
  );
  return data;
}

export async function getOwnerIntegrationKeyMeta(
  ownerId?: string,
): Promise<OwnerIntegrationKeyMeta> {
  const { data } = await axiosClient.get<OwnerIntegrationKeyMeta>(
    "/api/owner/integration-key",
    { params: ownerId ? { ownerId } : undefined },
  );
  return data;
}

export async function regenerateOwnerIntegrationKey(
  ownerId?: string,
): Promise<RegenerateOwnerIntegrationKeyResponse> {
  const { data } = await axiosClient.post<RegenerateOwnerIntegrationKeyResponse>(
    "/api/owner/integration-key/regenerate",
    ownerId ? { ownerId } : {},
  );
  return data;
}