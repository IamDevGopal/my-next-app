import { Suspense } from "react";
import { AuthCard } from "@/features/auth/components/auth-card";
import { CompanyVerificationFlow } from "@/features/auth/components/company-verification-flow";

export default function CompanyVerificationPage() {
  return (
    <AuthCard
      title="Verify your company"
      subtitle="Complete email and domain ownership checks."
    >
      <Suspense fallback={<p role="status">Loading company setup…</p>}>
        <CompanyVerificationFlow />
      </Suspense>
    </AuthCard>
  );
}
