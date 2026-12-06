import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';

/**
 * Functional Result container for typed service and domain operations.
 */
export type Result<T, E = string> = { ok: true; data: T } | { ok: false; error: E };

/** Construct a successful Result wrapper. */
export function ok<T>(data: T): Result<T, never> {
  return { ok: true, data };
}

/** Construct a failure Result wrapper. */
export function err<E = string>(error: E): Result<never, E> {
  return { ok: false, error };
}

/**
 * Base application error carrying HTTP status code and machine-readable error code.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
  }
}

/** 400 Bad Request / schema validation failure. */
export class ValidationError extends AppError {
  constructor(message: string, code = 'VALIDATION_ERROR') {
    super(message, 400, code);
  }
}

/** 401 Authentication required error. */
export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'UNAUTHENTICATED');
  }
}

/** 403 Insufficient role or resource ownership error. */
export class AuthorizationError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

/** 404 Requested entity does not exist. */
export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

/** 429 Rate limit exceeded error. */
export class RateLimitError extends AppError {
  constructor(message = 'Rate limit exceeded. Please try again shortly.') {
    super(message, 429, 'RATE_LIMITED');
  }
}

/**
 * Safely parse a JSON request body, returning a typed Result instead of throwing SyntaxError.
 */
export async function parseJsonBody<T = unknown>(req: Request): Promise<Result<T, ValidationError>> {
  try {
    const body = (await req.json()) as T;
    return ok(body);
  } catch {
    return err(new ValidationError('Malformed JSON request body', 'INVALID_JSON'));
  }
}

/**
 * Convert an unknown thrown error into a consistent JSON NextResponse without leaking stack traces.
 */
export function toErrorResponse(error: unknown, fallbackMessage = 'Internal server error'): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.statusCode });
  }
  logger.error(fallbackMessage, {
    detail: error instanceof Error ? error.message : String(error),
  });
  return NextResponse.json({ error: fallbackMessage, code: 'INTERNAL_ERROR' }, { status: 500 });
}
