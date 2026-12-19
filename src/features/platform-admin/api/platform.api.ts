import { apiRequest } from "@/lib/http/api-client";
import {
  platformMfaEnrollmentSchema,
  platformMfaConfirmationSchema,
} from "../schemas/platform.schema";
export async function beginPlatformMfa(
  email: string,
  password: string,
  signal: AbortSignal,
  recoveryCode?: string,
) {
  const response = await apiRequest<unknown>("/platform/mfa/enroll", {
    method: "POST",
    signal,
    body: { email, password, ...(recoveryCode ? { recoveryCode } : {}) },
    skipAuthRefresh: true,
  });
  return platformMfaEnrollmentSchema.parse(response.data);
}
export async function confirmPlatformMfa(
  email: string,
  password: string,
  code: string,
  enrollmentToken: string,
  signal: AbortSignal,
) {
  const response = await apiRequest<unknown>("/platform/mfa/confirm", {
    method: "POST",
    signal,
    body: { email, password, code, enrollmentToken },
    skipAuthRefresh: true,
  });
  return platformMfaConfirmationSchema.parse(response.data);
}
import {
  platformLoginSchema,
  platformCompaniesSchema,
  platformCapabilitiesSchema,
  platformOperationsSchema,
  platformAuditSchema,
} from "../schemas/platform.schema";
export async function platformCapabilities(token: string, signal: AbortSignal) {
  const response = await apiRequest<unknown>("/platform/capabilities", {
    headers: { authorization: `Bearer ${token}` },
    signal,
    skipAuthRefresh: true,
  });
  return platformCapabilitiesSchema.parse(response.data);
}
export async function platformOperations(token: string, signal: AbortSignal) {
  const response = await apiRequest<unknown>("/platform/operations", {
    headers: { authorization: `Bearer ${token}` },
    signal,
    skipAuthRefresh: true,
  });
  return platformOperationsSchema.parse(response.data);
}
export async function platformAudit(token: string, signal: AbortSignal) {
  const response = await apiRequest<unknown>("/platform/audit", {
    headers: { authorization: `Bearer ${token}` },
    signal,
    skipAuthRefresh: true,
  });
  return platformAuditSchema.parse(response.data);
}
/* Explicit authorization headers keep platform sessions outside customer refresh/storage. */
export async function platformLogin(
  email: string,
  password: string,
  code: string,
  signal: AbortSignal,
) {
  const response = await apiRequest<unknown>("/platform/login", {
    method: "POST",
    body: { email, password, code },
    signal,
    skipAuthRefresh: true,
  });
  return platformLoginSchema.parse(response.data);
}
export async function platformCompanies(
  token: string,
  signal: AbortSignal,
  after?: string,
) {
  const response = await apiRequest<unknown>(
    `/platform/companies${after ? `?after=${encodeURIComponent(after)}` : ""}`,
    {
      headers: { authorization: `Bearer ${token}` },
      signal,
      skipAuthRefresh: true,
    },
  );
  return platformCompaniesSchema.parse(response.data);
}
export async function platformCompanyStatus(
  token: string,
  signal: AbortSignal,
  companyId: string,
  status: string,
  currentPassword: string,
) {
  const response = await apiRequest<unknown>(
    `/platform/companies/${encodeURIComponent(companyId)}/status`,
    {
      method: "PATCH",
      headers: { authorization: `Bearer ${token}` },
      body: { status, currentPassword },
      signal,
      skipAuthRefresh: true,
    },
  );
  return response.message;
}
export async function platformLogout(token: string, signal: AbortSignal) {
  await apiRequest<unknown>("/platform/logout", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    signal,
    skipAuthRefresh: true,
  });
}
