import { z } from "zod";
import type { ApiResponse } from "./api-response.type";

const meta = z.object({
  timestamp: z.string(),
  path: z.string(),
  method: z.string(),
  statusCode: z.number().int(),
  requestId: z.string().optional(),
});
const envelope = z.discriminatedUnion("success", [
  z.object({
    success: z.literal(true),
    message: z.string(),
    data: z.unknown(),
    meta,
  }),
  z.object({
    success: z.literal(false),
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.unknown().optional(),
    }),
    meta,
  }),
]);

export function parseApiResponse<T>(
  value: unknown,
  status: number,
): ApiResponse<T> {
  const parsed = envelope.safeParse(value);
  if (
    !parsed.success ||
    parsed.data.meta.statusCode !== status ||
    parsed.data.success !== (status >= 200 && status < 300)
  ) {
    throw new Error("API returned an invalid response. Please retry.");
  }
  return parsed.data as ApiResponse<T>;
}
