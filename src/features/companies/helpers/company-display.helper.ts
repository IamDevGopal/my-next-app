const labels: Record<string, string> = {
  ACTIVE: "Active",
  PENDING: "Awaiting activation",
  SUSPENDED: "Suspended",
  DISABLED: "Disabled",
  ARCHIVED: "Archived",
  REMOVED: "Removed",
  COMPANY_OWNER: "Company owner",
  COMPANY_ADMIN: "Administrator",
  COMPANY_MEMBER: "Employee",
  WORKSPACE_OWNER: "Workspace owner",
  WORKSPACE_ADMIN: "Administrator",
  WORKSPACE_MEMBER: "Member",
  WORKSPACE_VIEWER: "Viewer",
};
const activities: Record<string, string> = {
  "company.development_fixture_created": "Demo company created",
  "company.onboarded": "Company registration completed",
  "company.profile.updated": "Company profile updated",
  "company.employee.provisioned": "Employee invited",
  "company.employee.activation.resent": "Activation invitation resent",
  "company.employee.activated": "Employee account activated",
  "company.employee.status.changed": "Employee access updated",
  "company.employee.sessions.revoked": "Employee sessions signed out",
  "company.employee.role.changed": "Company role updated",
  "company.ownership.transferred": "Company ownership transferred",
  "company.domain.claimed": "Company domain verified",
  "workspace.created": "Workspace created",
  "workspace.updated": "Workspace settings updated",
  "workspace.membership.changed": "Workspace membership updated",
  "workspace.ownership.transferred": "Workspace ownership transferred",
};
export function companyLabel(value: string): string {
  return labels[value] ?? "Unavailable";
}
export function companyActivity(value: string): string {
  return activities[value] ?? "Administrative activity";
}
export function companyDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
