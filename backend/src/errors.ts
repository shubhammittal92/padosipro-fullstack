/**
 * Domain error carrying an HTTP status plus optional extra response fields
 * (e.g. attemptsLeft, retryAfterSeconds, needsVerification). The central error
 * handler turns this into `{ error, ...details }`.
 */
export class HttpError extends Error {
  readonly statusCode: number;
  readonly details?: Record<string, unknown>;

  constructor(statusCode: number, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.details = details;
  }
}
