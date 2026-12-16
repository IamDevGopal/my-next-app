import { z } from "zod";

export const workspaceSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    kind: z.enum(["PERSONAL", "COMPANY"]),
    role: z.enum([
      "WORKSPACE_OWNER",
      "WORKSPACE_ADMIN",
      "WORKSPACE_MEMBER",
      "WORKSPACE_VIEWER",
    ]),
    company: z.object({ id: z.string().uuid(), name: z.string() }).nullable(),
  })
  .refine((workspace) =>
    workspace.kind === "PERSONAL"
      ? workspace.company === null
      : workspace.company !== null,
  );

export const workspaceListSchema = z.object({
  workspaces: z.array(workspaceSchema).max(50),
  nextCursor: z.string().uuid().nullable(),
});
export type WorkspaceData = z.infer<typeof workspaceSchema>;
