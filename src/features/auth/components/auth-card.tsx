interface AuthCardProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <section className="w-full rounded-ui border border-border bg-surface p-6 shadow-[0_8px_32px_-16px] shadow-foreground/15 sm:p-9">
      <div className="mb-7">
        <h1 className="text-[1.65rem] font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}
