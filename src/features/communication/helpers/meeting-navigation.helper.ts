import type { CommunicationContext } from "../types/communication.type";

export function meetingsHref(
  context: CommunicationContext = {},
  options: { schedule?: boolean; title?: string } = {},
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(context))
    if (value) query.set(key, value);
  if (options.schedule) query.set("schedule", "true");
  if (options.title) query.set("title", options.title.slice(0, 180));
  return "/dashboard/meetings" + (query.size ? "?" + query : "");
}
