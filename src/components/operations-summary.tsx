/* Shared presentation only; each feature owns authorization, fetching and schemas. */
export function StatusCounts({
  title,
  rows,
}: {
  title: string;
  rows: { kind?: string; status: string; count: number }[];
}) {
  return (
    <section className="rounded-ui border border-border p-4">
      <h3 className="font-semibold">{title}</h3>
      {rows.length ? (
        <ul className="mt-2 space-y-1">
          {rows.map((row) => (
            <li key={`${row.kind ?? ""}:${row.status}`}>
              {row.kind
                ? `${row.kind.toLowerCase().replaceAll("_", " ")} · `
                : ""}
              {row.status.toLowerCase()}: {row.count}
            </li>
          ))}
        </ul>
      ) : (
        <p>No records.</p>
      )}
    </section>
  );
}

export function RecentAudit({
  entries,
}: {
  entries: {
    id: string;
    actorId: string | null;
    action: string;
    createdAt: string;
  }[];
}) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">Recent audit (latest 50)</h3>
      {entries.length ? (
        <ol className="space-y-2">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="break-words rounded-ui border border-border p-3"
            >
              <p>{entry.action}</p>
              <time dateTime={entry.createdAt}>
                {new Date(entry.createdAt).toLocaleString()}
              </time>
              <p className="text-sm text-muted-foreground">
                Actor: {entry.actorId ?? "Unavailable"}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p>No audit entries.</p>
      )}
    </section>
  );
}
