export function notificationLink(value: string | null): string | null {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\"))
    return null;
  try {
    const url = new URL(value, "https://taskflow.invalid");
    if (
      url.origin !== "https://taskflow.invalid" ||
      !/^\/dashboard(?:\/|$)/.test(url.pathname)
    )
      return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}
