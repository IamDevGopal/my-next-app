import { AuthCard } from "@/features/auth/components/auth-card";
import { CompanyRegistrationForm } from "@/features/auth/components/company-registration-form";

export default function CompanyRegistrationPage() {
  return (
    <AuthCard
      title="Create a company environment"
      subtitle="An isolated home for your company accounts and workspaces."
    >
      <CompanyRegistrationForm />
    </AuthCard>
  );
}
