import { apiRequest } from "@/lib/http/api-client";
export async function activateManagedAccount(
  token: string,
  password: string,
  signal: AbortSignal,
) {
  const response = await apiRequest<unknown>("/auth/company/activate", {
    method: "POST",
    body: { token, password },
    signal,
    skipAuthRefresh: true,
  });
  return response.message;
}
