import { ApiError } from "./api-error";

export class RequestFailureError extends Error {
  constructor(
    message: string,
    readonly outcomeMayBeUnknown: boolean,
  ) {
    super(message);
    this.name = "RequestFailureError";
  }
}

export function isUncertainWrite(error: unknown): boolean {
  return (
    (error instanceof RequestFailureError && error.outcomeMayBeUnknown) ||
    (error instanceof ApiError && error.statusCode >= 500)
  );
}

export async function withRequestDeadline<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  options: {
    timeoutMs: number;
    signal?: AbortSignal;
    writing: boolean;
    label: string;
  },
): Promise<T> {
  const controller = new AbortController();
  const advice = options.writing
    ? "Refresh to confirm whether the change was saved before retrying."
    : "Please try again.";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancel: () => void = () => undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    cancel = () => {
      reject(
        new RequestFailureError(
          `${options.label} was cancelled. ${advice}`,
          options.writing,
        ),
      );
      controller.abort();
    };
    timer = setTimeout(() => {
      reject(
        new RequestFailureError(
          `${options.label} timed out. ${advice}`,
          options.writing,
        ),
      );
      controller.abort();
    }, options.timeoutMs);
  });
  options.signal?.addEventListener("abort", cancel, { once: true });
  if (options.signal?.aborted) cancel();
  try {
    /* Defer work so an already-cancelled request never starts a mutation. */
    return await Promise.race([
      deadline,
      Promise.resolve().then(() => {
        if (controller.signal.aborted)
          throw new RequestFailureError(
            "Request was cancelled before it started.",
            false,
          );
        return operation(controller.signal);
      }),
    ]);
  } catch (error) {
    if (
      error instanceof ApiError ||
      error instanceof RequestFailureError ||
      !options.writing
    )
      throw error;
    throw new RequestFailureError(
      `${options.label} could not be confirmed. ${advice}`,
      true,
    );
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", cancel);
  }
}
