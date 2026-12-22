export type PersistenceMode = "cookie" | "postgres";

export function persistenceMode(): PersistenceMode {
  return process.env.DATABASE_URL ? "postgres" : "cookie";
}

export function persistenceStatus() {
  const mode = persistenceMode();
  return {
    mode,
    active: "cookie" as const,
    postgresConfigured: Boolean(process.env.DATABASE_URL),
    note:
      mode === "postgres"
        ? "DATABASE_URL is present. Cookie and signed-token storage stay active until the Postgres adapter is switched on."
        : "Using consent cookies and signed booking tokens. Postgres can be enabled later with DATABASE_URL.",
  };
}
