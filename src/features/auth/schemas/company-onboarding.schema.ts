import { z } from "zod";
import { registerSchema } from "./auth.schema";

export const companyRegistrationSchema = registerSchema
  .omit({ password: true })
  .extend({
    companyName: z.string().trim().min(1, "Enter your company name").max(160),
    domain: z
      .string()
      .trim()
      .toLowerCase()
      .min(3)
      .max(253)
      .regex(/^[a-z0-9.-]+$/, "Enter a domain, without a URL or wildcard"),
  })
  .refine(
    (value) =>
      value.email.slice(value.email.lastIndexOf("@") + 1) === value.domain,
    { path: ["email"], message: "Use your email on the exact company domain" },
  );

export const companyProofSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  expiresAt: z.string().datetime(),
  domain: z.string(),
  email: z.string().email(),
  name: z.string(),
  companyName: z.string(),
  dnsName: z.string(),
  dnsValue: z.string(),
});
export const companyCompletionSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password: registerSchema.shape.password,
  name: registerSchema.shape.name,
  companyName: z.string().trim().min(1).max(160),
});
export type CompanyCompletionValues = z.infer<typeof companyCompletionSchema>;
export type CompanyProof = z.infer<typeof companyProofSchema>;
export type CompanyRegistrationValues = z.infer<
  typeof companyRegistrationSchema
>;
