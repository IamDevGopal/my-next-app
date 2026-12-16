import { z } from "zod";
export const companyOperationsSchema = z.object({
  nextCursor: z.string().uuid().nullable(),
  accounts: z.array(
    z.object({
      kind: z.string(),
      status: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  workspaces: z.array(
    z.object({
      kind: z.string(),
      status: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  entries: z.array(
    z.object({
      id: z.string().uuid(),
      actorId: z.string().uuid(),
      actor: z
        .object({ name: z.string(), email: z.string().email() })
        .nullable(),
      action: z.string(),
      createdAt: z.string().datetime(),
    }),
  ),
  sampledAt: z.string().datetime(),
});
export const domainChallengeSchema = z.object({
  proof: z.string(),
  dnsName: z.string(),
  dnsValue: z.string(),
  expiresAt: z.string().datetime(),
});
export const employeeSessionsSchema = z.object({
  sessions: z.array(
    z.object({
      id: z.string().uuid(),
      deviceName: z.string().nullable(),
      userAgent: z.string().nullable(),
      ipAddress: z.string().nullable(),
      createdAt: z.string().datetime(),
      expiresAt: z.string().datetime(),
    }),
  ),
  nextCursor: z.string().nullable(),
});
export const employeeSchema = z.object({
  id: z.string().uuid(),
  email: z.string(),
  name: z.string(),
  companyRole: z.enum(["COMPANY_OWNER", "COMPANY_ADMIN", "COMPANY_MEMBER"]),
  status: z.enum(["ACTIVE", "PENDING", "SUSPENDED", "DISABLED"]),
  isEmailVerified: z.boolean(),
});
export const companyProfileSchema = z.object({
  role: z.enum(["COMPANY_OWNER", "COMPANY_ADMIN"]),
  company: z.object({
    id: z.string().uuid(),
    name: z.string(),
    status: z.string(),
    domains: z.array(
      z.object({ domain: z.string(), verifiedAt: z.string().datetime() }),
    ),
  }),
});
export const companyWorkspaceSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  status: z.enum(["ACTIVE", "ARCHIVED"]),
  createdAt: z.string().datetime(),
  membersCount: z.number().int().nonnegative(),
  owner: z.object({ name: z.string(), email: z.string().email() }).nullable(),
});
export const companyEmployeesSchema = z.object({
  employees: z.array(employeeSchema),
  nextCursor: z.string().nullable(),
});
export const companyWorkspacesSchema = z.object({
  workspaces: z.array(companyWorkspaceSchema),
  nextCursor: z.string().nullable(),
});
export const companyMembersSchema = z.object({
  members: z.array(
    z.object({
      userId: z.string().uuid(),
      role: z.enum([
        "WORKSPACE_OWNER",
        "WORKSPACE_ADMIN",
        "WORKSPACE_MEMBER",
        "WORKSPACE_VIEWER",
      ]),
      status: z.enum(["ACTIVE", "REMOVED"]),
      user: employeeSchema
        .pick({
          id: true,
          name: true,
          email: true,
          status: true,
          isEmailVerified: true,
        })
        .nullable(),
    }),
  ),
  nextCursor: z.string().nullable(),
});
