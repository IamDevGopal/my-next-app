import { Suspense } from "react";
import { AuthCard } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/login-form";

export default function LoginPage() {
  return <AuthCard title="Welcome back" subtitle="Sign in to pick up where you left off."><Suspense fallback={<p role="status" className="py-8 text-sm text-muted">Loading sign-in form…</p>}><LoginForm /></Suspense></AuthCard>;
}
