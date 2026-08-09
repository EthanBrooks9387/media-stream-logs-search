const BASE_URL = "https://api.infrai.cc";
const MAX_ATTEMPTS = 4;

type Envelope<T> = {
  ok: boolean;
  data?: T;
  error?: { message?: string; hint?: string } | string;
  metadata?: unknown;
};

export type MediaLog = {
  level: "info" | "warn" | "error";
  message: string;
  service: string;
  environment: string;
  timestamp: string;
  trace_id: string;
  metadata: Record<string, string | number | boolean>;
};

type SearchFilters = {
  q: string;
  service: string;
  environment: string;
  limit: number;
};

const pause = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function retryDelay(response: Response, attempt: number): number {
  const value = response.headers.get("Retry-After");
  if (!value) return 2 ** attempt * 1000;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const dateDelay = Date.parse(value) - Date.now();
  return Number.isFinite(dateDelay) ? Math.max(0, dateDelay) : 2 ** attempt * 1000;
}

async function request<T>(
  method: "GET" | "POST",
  path: "/v1/logs/ingest" | "/v1/logs/search",
  options: { payload?: unknown; query?: Record<string, string | number> } = {},
): Promise<T> {
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("Set INFRAI_API_KEY before running this example.");
  const url = new URL(`${BASE_URL}${path}`);
  for (const [name, value] of Object.entries(options.query ?? {})) url.searchParams.set(name, String(value));

  let response: Response | undefined;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
        ...(options.payload ? { "Content-Type": "application/json" } : {}),
      },
      body: options.payload ? JSON.stringify(options.payload) : undefined,
    });
    if (response.status !== 429 || attempt === MAX_ATTEMPTS - 1) break;
    await pause(retryDelay(response, attempt));
  }

  if (!response) throw new Error("Infrai request did not produce a response.");
  const envelope = await response.json() as Envelope<T>;
  if (!envelope.ok) {
    const detail = typeof envelope.error === "string"
      ? envelope.error
      : envelope.error?.message ?? envelope.error?.hint ?? "The request was not accepted.";
    throw new Error(`Infrai request: ${detail}`);
  }
  return envelope.data as T;
}

export const infrai = {
  logs: {
    ingest: <T>(entries: MediaLog[], idempotency_key: string) =>
      request<T>("POST", "/v1/logs/ingest", { payload: { entries, idempotency_key } }),
    search: <T>(query: SearchFilters) => request<T>("GET", "/v1/logs/search", { query }),
  },
};
