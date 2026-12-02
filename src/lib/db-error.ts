export function getPrismaErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== "object") return undefined;
  const code = (err as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

export function logDbError(
  scope: string,
  message: string,
  err?: unknown,
): void {
  const errorName =
    err instanceof Error ? err.name : err !== undefined ? "UnknownError" : undefined;
  const code = getPrismaErrorCode(err);

  if (errorName || code) {
    console.error(`[${scope}] ${message}`, {
      ...(errorName ? { errorName } : {}),
      ...(code ? { code } : {}),
    });
  } else {
    console.error(`[${scope}] ${message}`);
  }
}
