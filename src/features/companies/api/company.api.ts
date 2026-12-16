import type { TableQuery } from "@/components/ui/table-controls";
import type { ZodType } from "zod";
import { apiRequest } from "@/lib/http/api-client";
import {
  domainChallengeSchema,
  employeeSessionsSchema,
} from "../schemas/company.schema";
import {
  companyProfileSchema,
  companyOperationsSchema,
  companyEmployeesSchema,
  companyWorkspacesSchema,
  companyMembersSchema,
} from "../schemas/company.schema";
export async function getCompanyOperations(
  accessToken: string,
  signal: AbortSignal,
  after?: string,
  table?: TableQuery,
) {
  const query = governanceQuery(after, table);
  const response = await apiRequest<unknown>(`/company/operations?${query}`, {
    accessToken,
    signal,
  });
  return companyResponse(companyOperationsSchema, response.data);
}
export async function getCompany(accessToken: string, signal: AbortSignal) {
  const response = await apiRequest<unknown>("/company", {
    accessToken,
    signal,
  });
  return companyResponse(companyProfileSchema, response.data);
}
export async function getEmployees(
  accessToken: string,
  signal: AbortSignal,
  after?: string,
  search?: string,
  table?: TableQuery,
) {
  const query = governanceQuery(after, table);
  if (after) query.set("after", after);
  if (search) query.set("search", search);
  const response = await apiRequest<unknown>(
    `/company/employees?${query.toString()}`,
    { accessToken, signal },
  );
  return companyResponse(companyEmployeesSchema, response.data);
}
export async function getCompanyWorkspaces(
  accessToken: string,
  signal: AbortSignal,
  after?: string,
  table?: TableQuery,
) {
  const response = await apiRequest<unknown>(
    `/company/workspaces?${governanceQuery(after, table)}`,
    { accessToken, signal },
  );
  return companyResponse(companyWorkspacesSchema, response.data);
}
export async function getCompanyMembers(
  accessToken: string,
  signal: AbortSignal,
  workspaceId: string,
  after?: string,
  table?: TableQuery,
) {
  const response = await apiRequest<unknown>(
    `/company/workspaces/${encodeURIComponent(workspaceId)}/members?${governanceQuery(after, table)}`,
    { accessToken, signal },
  );
  return companyResponse(companyMembersSchema, response.data);
}
export async function mutateCompany(
  accessToken: string,
  signal: AbortSignal,
  path: string,
  method: "POST" | "PATCH" | "PUT",
  body: Record<string, unknown>,
) {
  const response = await apiRequest<unknown>(`/company${path}`, {
    accessToken,
    signal,
    method,
    body,
  });
  return response.message;
}

export async function companyDomainChallenge(
  accessToken: string,
  signal: AbortSignal,
  domain: string,
  currentPassword: string,
) {
  const response = await apiRequest<unknown>("/company/domains/challenge", {
    method: "POST",
    accessToken,
    signal,
    body: { domain, currentPassword },
  });
  return companyResponse(domainChallengeSchema, response.data);
}

export async function employeeSessions(
  accessToken: string,
  signal: AbortSignal,
  userId: string,
  after?: string,
  search?: string,
  limit = 25,
  sortBy = "createdAt",
  sortOrder = "desc",
) {
  const query = new URLSearchParams({
    limit: String(limit),
    sortBy,
    sortOrder,
  });
  if (after) query.set("after", after);
  if (search) query.set("search", search);
  const response = await apiRequest<unknown>(
    `/company/employees/${encodeURIComponent(userId)}/sessions?${query}`,
    { accessToken, signal },
  );
  return companyResponse(employeeSessionsSchema, response.data);
}

/* Reject incomplete records without exposing validation internals or inventing display data. */
function companyResponse<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success)
    throw new Error(
      "Company details are temporarily unavailable. Please refresh or contact your administrator.",
    );
  return result.data;
}

function governanceQuery(after?: string, table?: TableQuery) {
  const query = new URLSearchParams();
  if (after) query.set("after", after);
  if (table) {
    query.set("limit", String(table.limit));
    query.set("sortBy", table.sortBy);
    query.set("sortOrder", table.sortOrder);
    if (table.q) query.set("search", table.q);
    for (const [key, value] of Object.entries(table.filters))
      if (value) query.set(key, value);
  }
  return query;
}
