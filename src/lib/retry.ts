export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function retryDelayMs(attempt: number, retryAfterHeader?: string | null): number {
  const retryAfter = retryAfterHeader == null ? NaN : Number(retryAfterHeader);
  if (Number.isFinite(retryAfter) && retryAfter >= 0) return Math.min(30_000, retryAfter * 1000);
  return Math.min(16_000, 800 * 2 ** attempt);
}

export function shouldRetryStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

export function isQuotaStatus(status: number): boolean {
  return status === 429;
}
