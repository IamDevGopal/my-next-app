import type { z } from "zod";
import type {
  companyProfileSchema,
  companyWorkspaceSchema,
  employeeSchema,
} from "../schemas/company.schema";

export type CompanyProfile = z.infer<typeof companyProfileSchema>;
export type CompanyEmployee = z.infer<typeof employeeSchema>;
export type CompanyWorkspace = z.infer<typeof companyWorkspaceSchema>;
export type CompanyAdminRole = CompanyProfile["role"];
