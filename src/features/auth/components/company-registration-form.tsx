"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  companyRegistrationSchema,
  type CompanyRegistrationValues,
} from "../schemas/company-onboarding.schema";
import {
  registerCompany,
  resendCompanyVerification,
} from "../api/company-onboarding.api";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";
import { Button } from "@/components/ui/button";

export function CompanyRegistrationForm() {
  const form = useForm<CompanyRegistrationValues>({
    resolver: zodResolver(companyRegistrationSchema),
    defaultValues: {
      name: "",
      email: "",
      companyName: "",
      domain: "",
    },
  });
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  async function submit(values: CompanyRegistrationValues) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailure(null);
    try {
      const response = await registerCompany(values);
      setPendingEmail(values.email);
      setMessage(response.message);
      setDevToken(response.verificationToken ?? null);
      form.reset();
    } catch (error) {
      setFailure(getErrorMessage(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function resend() {
    if (!pendingEmail || lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailure(null);
    setDevToken(null);
    try {
      const response = await resendCompanyVerification(pendingEmail);
      setMessage(response.message);
      setDevToken(response.verificationToken ?? null);
    } catch (error) {
      setFailure(getErrorMessage(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm leading-6 text-muted">
        Use your company email. Setup requires email verification and access to
        your domain&apos;s DNS settings. The company owns the administrator
        account and its workspaces.
      </p>
      {pendingEmail ? (
        <div className="space-y-4">
          <FormMessage tone="success">{message}</FormMessage>
          <p className="text-sm text-muted">
            Check {pendingEmail}. This does not replace an existing Cohespace
            account.
          </p>
          <Button onClick={() => void resend()} disabled={busy}>
            Resend verification email
          </Button>
          <p className="text-sm text-muted">
            Requests expire after 24 hours. Start a fresh request if yours has
            expired; an eligible new request will provide a new DNS record.
          </p>
          <Button
            disabled={busy}
            onClick={() => {
              form.reset({
                name: "",
                email: pendingEmail,
                companyName: "",
                domain: "",
              });
              setPendingEmail(null);
              setMessage(null);
              setFailure(null);
              setDevToken(null);
            }}
          >
            Start a fresh request
          </Button>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={form.handleSubmit(submit)}
        >
          <FormField
            label="Company name"
            autoComplete="organization"
            required
            error={form.formState.errors.companyName?.message}
            {...form.register("companyName")}
          />
          <FormField
            label="Company domain"
            placeholder="acme.com"
            autoCapitalize="none"
            required
            error={form.formState.errors.domain?.message}
            {...form.register("domain")}
          />
          <FormField
            label="Your full name"
            autoComplete="name"
            required
            error={form.formState.errors.name?.message}
            {...form.register("name")}
          />
          <FormField
            label="Company email"
            type="email"
            autoComplete="email"
            required
            error={form.formState.errors.email?.message}
            {...form.register("email")}
          />
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={busy}
          >
            {busy ? "Submitting…" : "Start company setup"}
          </Button>
        </form>
      )}
      {failure && <FormMessage tone="danger">{failure}</FormMessage>}
      {devToken && (
        <FormMessage tone="code">
          <Link href={`/company/verify#token=${encodeURIComponent(devToken)}`}>
            Open development verification link
          </Link>
        </FormMessage>
      )}
      <Link href="/login" className="block text-sm font-semibold text-primary">
        Back to sign in
      </Link>
    </div>
  );
}
