import "server-only";
import { NextResponse } from "next/server";
import { UnauthorizedError } from "@/lib/auth/agent-token";

export type ApiErrorBody = { error: string; details?: unknown };

export function json<T>(body: T, status = 200): NextResponse {
  return NextResponse.json(body, { status });
}

export function errorJson(
  status: number,
  error: string,
  details?: unknown,
): NextResponse<ApiErrorBody> {
  const body: ApiErrorBody =
    details === undefined ? { error } : { error, details };
  return NextResponse.json(body, { status });
}

export function unauthorized(message = "Unauthorized") {
  return errorJson(401, message);
}

export function badRequest(message: string, details?: unknown) {
  return errorJson(400, message, details);
}

export function notFound(message = "Not found") {
  return errorJson(404, message);
}

export function forbidden(message = "Forbidden") {
  return errorJson(403, message);
}

export function tooManyRequests(message = "Rate limit exceeded") {
  return errorJson(429, message);
}

export function serverError(message = "Internal server error") {
  return errorJson(500, message);
}

export function handleUnknownError(err: unknown) {
  if (err instanceof UnauthorizedError) return unauthorized(err.message);
  console.error("api error", err);
  return serverError();
}
