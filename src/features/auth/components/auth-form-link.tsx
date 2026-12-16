import Link from "next/link";
import type { ReactNode } from "react";

type AuthFormLinkProps = {
  children: ReactNode;
  href: string;
};

export function AuthFormLink({ children, href }: AuthFormLinkProps) {
  return (
    <Link
      className="block text-center text-sm font-semibold text-primary transition hover:text-primary-hover"
      href={href}
    >
      {children}
    </Link>
  );
}
