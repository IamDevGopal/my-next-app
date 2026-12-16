import { AuthCard } from "@/features/auth/components/auth-card";
import { RegisterForm } from "@/features/auth/components/register-form";
import Link from "next/link";

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create your personal account"
      subtitle="Your own account and private default workspace."
    >
      <RegisterForm />
      <Link
        href="/company/register"
        className="mt-5 block text-center text-sm font-semibold text-primary"
      >
        Set up a company instead
      </Link>
    </AuthCard>
  );
}
