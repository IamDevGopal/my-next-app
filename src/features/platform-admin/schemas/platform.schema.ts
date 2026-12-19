import { z } from "zod";
const statusCount = z.object({
  status: z.string(),
  count: z.number().int().nonnegative(),
  kind: z.string().optional(),
});
export const platformCapabilitiesSchema = z.object({
  permissions: z.array(
    z.enum([
      "companies.read",
      "companies.manage",
      "observability.read",
      "audit.read",
    ]),
  ),
});
export const platformAuditSchema = z.object({
  entries: z.array(
    z.object({
      id: z.string().uuid(),
      actorId: z.string().uuid().nullable(),
      action: z.string(),
      createdAt: z.string().datetime(),
    }),
  ),
});
export const platformOperationsSchema = z.object({
  companies: z.array(statusCount),
  accounts: z.array(statusCount),
  workspaces: z.array(statusCount),
  notifications: z.object({
    deliveries: z.array(statusCount),
    pendingIntents: z.number().int().nonnegative(),
    failedIntents: z.number().int().nonnegative(),
  }),
  health: z.object({
    status: z.enum(["ok", "error"]),
    timestamp: z.string().datetime(),
    checks: z.object({
      database: z.object({ status: z.enum(["up", "down"]) }),
      redis: z.object({ status: z.enum(["up", "down"]) }),
    }),
  }),
  http: z.object({
    requests: z.number().nonnegative(),
    errors: z.number().nonnegative(),
    durationSeconds: z.number().nonnegative(),
  }),
  tracingConfigured: z.boolean(),
  sampledAt: z.string().datetime(),
});
export const platformMfaEnrollmentSchema = z.object({
  secret: z.string(),
  uri: z.string(),
  enrollmentToken: z.string().regex(/^[a-f0-9]{64}$/),
});
export const platformMfaConfirmationSchema = z.object({
  recoveryCodes: z.array(z.string()),
});
export const platformLoginSchema = z.object({
  accessToken: z.string().regex(/^platform\.[A-Za-z0-9_-]{43}$/),
  expiresAt: z.string().datetime(),
  administrator: z.object({
    id: z.string().uuid(),
    email: z.string(),
    name: z.string(),
  }),
});
export const platformCompaniesSchema = z.object({
  companies: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      status: z.enum(["ACTIVE", "SUSPENDED", "ARCHIVED"]),
      createdAt: z.string().datetime(),
    }),
  ),
  nextCursor: z.string().nullable(),
});
