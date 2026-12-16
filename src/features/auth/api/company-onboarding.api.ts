import { z } from "zod";
import { apiRequest } from "@/lib/http/api-client";
import {
  companyProofSchema,
  type CompanyRegistrationValues,
  type CompanyCompletionValues,
} from "../schemas/company-onboarding.schema";

const pendingSchema = z.object({ verificationToken: z.string().optional() });

export async function registerCompany(body: CompanyRegistrationValues) {
  const response = await apiRequest<unknown>("/auth/company/register", {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
  return { message: response.message, ...pendingSchema.parse(response.data) };
}

export async function resendCompanyVerification(email: string) {
  const response = await apiRequest<unknown>("/auth/company/resend", {
    method: "POST",
    body: { email },
    skipAuthRefresh: true,
  });
  return { message: response.message, ...pendingSchema.parse(response.data) };
}

export async function verifyCompanyEmail(token: string) {
  const response = await apiRequest<unknown>("/auth/company/verify-email", {
    method: "POST",
    body: { token },
    skipAuthRefresh: true,
  });
  return companyProofSchema.parse(response.data);
}

export async function completeCompany(body: CompanyCompletionValues) {
  const response = await apiRequest<unknown>("/auth/company/complete", {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
  return {
    message: response.message,
    ...z
      .object({ companyId: z.string().uuid(), workspaceId: z.string().uuid() })
      .parse(response.data),
  };
}
