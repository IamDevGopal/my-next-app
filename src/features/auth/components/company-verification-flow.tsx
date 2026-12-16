"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  completeCompany,
  resendCompanyVerification,
  verifyCompanyEmail,
} from "../api/company-onboarding.api";
import {
  companyCompletionSchema,
  companyProofSchema,
  type CompanyProof,
} from "../schemas/company-onboarding.schema";
import { getErrorMessage } from "@/lib/http/get-error-message";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";
import { Button } from "@/components/ui/button";

const storageKey = "taskflow.company-onboarding";

function clearStoredProof() {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    /* Server expiration and consumption remain authoritative. */
  }
}

export function CompanyVerificationFlow() {
  const [emailToken, setEmailToken] = useState<string | null>(null);
  const [proof, setProof] = useState<CompanyProof | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const lock = useRef(false);
  const flowVersion = useRef(0);

  useEffect(() => {
    function readLocation() {
      flowVersion.current += 1;
      lock.current = false;
      setBusy(false);
      setDone(false);
      setMessage(null);
      setFailure(null);
      setDevToken(null);
      setPassword("");
      setProof(null);
      const token = new URLSearchParams(window.location.hash.slice(1)).get(
        "token",
      );
      setEmailToken(token);
      if (token) {
        clearStoredProof();
        return;
      }
      try {
        const raw = sessionStorage.getItem(storageKey);
        const saved = raw
          ? companyProofSchema.safeParse(JSON.parse(raw))
          : null;
        if (saved?.success && Date.parse(saved.data.expiresAt) > Date.now()) {
          setProof(saved.data);
          setEmail(saved.data.email);
          setName(saved.data.name);
          setCompanyName(saved.data.companyName);
        } else clearStoredProof();
      } catch {
        /* A tab may continue without browser persistence. */
      }
    }
    readLocation();
    window.addEventListener("hashchange", readLocation);
    window.addEventListener("popstate", readLocation);
    return () => {
      flowVersion.current += 1;
      window.removeEventListener("hashchange", readLocation);
      window.removeEventListener("popstate", readLocation);
    };
  }, []);

  async function run(action: "verify" | "complete" | "resend") {
    if (lock.current) return;
    lock.current = true;
    const version = flowVersion.current;
    setBusy(true);
    setFailure(null);
    setMessage(null);
    try {
      if (action === "verify") {
        if (!emailToken || !/^[A-Za-z0-9_-]{43}$/.test(emailToken))
          throw new Error("Open a valid company verification email.");
        /* Explicit user action consumes the secret; fragments never enter HTTP URLs. */
        window.history.replaceState(
          window.history.state,
          "",
          "/company/verify",
        );
        setEmailToken(null);
        const result = await verifyCompanyEmail(emailToken);
        if (version !== flowVersion.current) return;
        setProof(result);
        setEmail(result.email);
        setName(result.name);
        setCompanyName(result.companyName);
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(result));
        } catch {
          /* The current tab can continue without persistence. */
        }
      } else if (action === "complete") {
        if (!proof || Date.parse(proof.expiresAt) <= Date.now())
          throw new Error(
            "Onboarding proof expired. Request a new verification email. If setup started over 24 hours ago, restart company setup.",
          );
        const parsed = companyCompletionSchema.safeParse({
          token: proof.token,
          password,
          name,
          companyName,
        });
        if (!parsed.success)
          throw new Error(
            parsed.error.issues[0]?.message ?? "Check company setup details.",
          );
        const result = await completeCompany(parsed.data);
        if (version !== flowVersion.current) return;
        setDone(true);
        setProof(null);
        setPassword("");
        setMessage(result.message);
        clearStoredProof();
      } else {
        const result = await resendCompanyVerification(
          email.trim().toLowerCase(),
        );
        if (version !== flowVersion.current) return;
        setMessage(result.message);
        setDevToken(result.verificationToken ?? null);
        setProof(null);
        setEmailToken(null);
        setPassword("");
        clearStoredProof();
      }
    } catch (error) {
      if (version === flowVersion.current) setFailure(getErrorMessage(error));
    } finally {
      if (version === flowVersion.current) {
        lock.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm leading-6 text-muted">
        Verify your company email and domain, then set your owner account
        password. This setup does not change the account currently signed in on
        this browser.
      </p>
      {message && <FormMessage tone="success">{message}</FormMessage>}
      {failure && <FormMessage tone="danger">{failure}</FormMessage>}
      {!done &&
        (proof ? (
          <form
            className="space-y-4 rounded-ui border border-border p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run("complete");
            }}
          >
            <h2 className="text-lg font-semibold">Verify {proof.domain}</h2>
            <p className="text-sm text-muted">
              Owner account: {proof.email}. Review your details and add this TXT
              record in your DNS provider. Keep the record until setup
              completes.
            </p>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-semibold">Record name</dt>
                <dd className="mt-1 break-all font-mono">{proof.dnsName}</dd>
              </div>
              <div>
                <dt className="font-semibold">TXT value</dt>
                <dd className="mt-1 break-all font-mono">{proof.dnsValue}</dd>
              </div>
            </dl>
            <FormField
              label="Your name"
              autoComplete="name"
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={busy}
            />
            <FormField
              label="Company name"
              autoComplete="organization"
              required
              maxLength={160}
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
              disabled={busy}
            />
            <FormField
              label="Owner account password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
            />
            <p className="text-sm text-muted">
              DNS changes may take time. If completion times out, try signing in
              with this email and password before restarting setup.
            </p>
            <Button variant="primary" type="submit" disabled={busy}>
              Verify domain and create company
            </Button>
          </form>
        ) : emailToken ? (
          <Button
            variant="primary"
            onClick={() => void run("verify")}
            disabled={busy}
          >
            Verify company email
          </Button>
        ) : null)}
      {!done && (
        <form
          className="space-y-3 border-t border-border pt-5"
          onSubmit={(event) => {
            event.preventDefault();
            void run("resend");
          }}
        >
          <FormField
            label="Company email"
            type="email"
            autoComplete="email"
            required
            value={email}
            disabled={busy}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Button type="submit" disabled={busy}>
            Request a new verification email
          </Button>
          <p className="text-sm text-muted">
            Setup requests expire after 24 hours. If yours expired or a new
            email does not arrive, start a fresh request and use its new DNS
            record.
          </p>
          <Link
            href="/company/register"
            className="block text-sm font-semibold text-primary"
          >
            Restart company setup
          </Link>
        </form>
      )}
      {busy && (
        <p role="status" className="text-sm text-muted">
          Please wait…
        </p>
      )}
      {devToken && (
        <a
          href={`#token=${encodeURIComponent(devToken)}`}
          className="block text-sm text-primary"
        >
          Open development verification link
        </a>
      )}
      <Link href="/login" className="block text-sm font-semibold text-primary">
        Sign in
      </Link>
    </div>
  );
}
