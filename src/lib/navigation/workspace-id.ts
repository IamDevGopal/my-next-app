import { z } from "zod";

export function readWorkspaceId(value: string | null): string | null {
  return z.string().uuid().safeParse(value).success ? value : null;
}
