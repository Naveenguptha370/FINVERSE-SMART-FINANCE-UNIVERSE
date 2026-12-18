export interface HealthPayload {
  status: "ok" | "error";
  database: "sqlite" | "mysql";
  timestamp: string;
  message?: string;
}

/**
 * Builds a standardized health-check response payload.
 */
export function buildHealthPayload(params: {
  ok: boolean;
  database?: "sqlite" | "mysql";
  message?: string;
}): HealthPayload {
  const database = params.database ?? "sqlite";
  const timestamp = new Date().toISOString();

  if (params.ok) {
    return { status: "ok", database, timestamp };
  }

  return {
    status: "error",
    database,
    timestamp,
    message: params.message ?? "Database connectivity check failed.",
  };
}
