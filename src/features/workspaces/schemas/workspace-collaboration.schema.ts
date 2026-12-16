import { z } from "zod";
export const workspacePersonSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});
export const workspaceDirectorySchema = z.object({
  users: z.array(workspacePersonSchema),
  nextCursor: z.string().nullable(),
});
export const workspaceMembersSchema = z.object({
  members: z.array(
    z.object({
      userId: z.string().uuid(),
      role: z.enum([
        "WORKSPACE_OWNER",
        "WORKSPACE_ADMIN",
        "WORKSPACE_MEMBER",
        "WORKSPACE_VIEWER",
      ]),
      createdAt: z.string().datetime(),
      user: workspacePersonSchema,
      sharedTeamsCount: z.number().int().nonnegative(),
    }),
  ),
  membersCount: z.number().int().nonnegative(),
  myTeamsCount: z.number().int().nonnegative(),
  nextCursor: z.string().nullable(),
});
export const workspaceInvitationsSchema = z.object({
  invitations: z.array(
    z.object({
      id: z.string().uuid(),
      role: z.enum(["WORKSPACE_MEMBER", "WORKSPACE_VIEWER"]),
      expiresAt: z.string().datetime(),
      workspace: z.object({ id: z.string().uuid(), name: z.string() }),
    }),
  ),
  nextCursor: z.string().nullable(),
});
