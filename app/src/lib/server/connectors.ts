import "server-only";

/**
 * Every external API call goes through `connector()`.
 *
 * On a Fly.io Sprite, set `<NAME>_GATEWAY_URL` to the connector's `gateway_base_url`
 * (from `curl -s https://api.sprites.dev/v1/gateway/list`). The Sprites gateway injects
 * the credential, so the Sprite never holds the key.
 *
 * Off a Sprite (local dev), we fall back to the provider's base URL plus a key from env.
 */
type Provider = "gemini" | "assemblyai" | "pushover" | "supabase" | "agentmail" | "elevenlabs";

type ProviderConfig = {
  gatewayEnv: string;
  baseUrl: () => string | undefined;
  authHeaders: () => Record<string, string> | undefined;
};

const providers: Record<Provider, ProviderConfig> = {
  gemini: {
    gatewayEnv: "GEMINI_GATEWAY_URL",
    baseUrl: () => "https://generativelanguage.googleapis.com",
    authHeaders: () =>
      process.env.GEMINI_API_KEY ? { "x-goog-api-key": process.env.GEMINI_API_KEY } : undefined,
  },
  assemblyai: {
    gatewayEnv: "ASSEMBLYAI_GATEWAY_URL",
    baseUrl: () => "https://api.assemblyai.com",
    authHeaders: () =>
      process.env.ASSEMBLYAI_API_KEY ? { authorization: process.env.ASSEMBLYAI_API_KEY } : undefined,
  },
  pushover: {
    gatewayEnv: "PUSHOVER_GATEWAY_URL",
    baseUrl: () => "https://api.pushover.net",
    authHeaders: () => (process.env.PUSHOVER_APP_TOKEN ? {} : undefined),
  },
  supabase: {
    gatewayEnv: "SUPABASE_GATEWAY_URL",
    baseUrl: () => process.env.SUPABASE_URL,
    authHeaders: (): Record<string, string> | undefined => {
      const key = process.env.SUPABASE_SECRET_KEY;
      if (!key) return undefined;
      // New sb_secret_ keys are not JWTs: send them only as `apikey`.
      return key.startsWith("sb_secret_")
        ? { apikey: key }
        : { apikey: key, authorization: `Bearer ${key}` };
    },
  },
  elevenlabs: {
    gatewayEnv: "ELEVENLABS_GATEWAY_URL",
    baseUrl: () => "https://api.elevenlabs.io",
    authHeaders: () =>
      process.env.ELEVENLABS_API_KEY ? { "xi-api-key": process.env.ELEVENLABS_API_KEY } : undefined,
  },
  agentmail: {
    gatewayEnv: "AGENTMAIL_GATEWAY_URL",
    baseUrl: () => "https://api.agentmail.to",
    authHeaders: () =>
      process.env.AGENTMAIL_API_KEY
        ? { authorization: `Bearer ${process.env.AGENTMAIL_API_KEY}` }
        : undefined,
  },
};

export class ConnectorError extends Error {
  constructor(
    public provider: Provider,
    public status: number,
    message: string,
  ) {
    super(`${provider} ${status}: ${message}`);
  }
  get retryable() {
    return this.status === 0 || this.status === 408 || this.status === 429 || this.status >= 500;
  }
}

export function connectorMode(p: Provider): "gateway" | "direct" | "missing" {
  const cfg = providers[p];
  if (process.env[cfg.gatewayEnv]) return "gateway";
  if (cfg.baseUrl() && cfg.authHeaders()) return "direct";
  return "missing";
}

export function isConfigured(p: Provider) {
  return connectorMode(p) !== "missing";
}

export async function connector(
  p: Provider,
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  const cfg = providers[p];
  const gateway = process.env[cfg.gatewayEnv];
  let url: string;
  let auth: Record<string, string> = {};
  if (gateway) {
    url = gateway.replace(/\/$/, "") + path;
  } else {
    const base = cfg.baseUrl();
    const headers = cfg.authHeaders();
    if (!base || !headers) throw new ConnectorError(p, 0, "not configured");
    url = base.replace(/\/$/, "") + path;
    auth = headers;
  }
  const { timeoutMs = 30_000, ...rest } = init;
  const headers = new Headers(rest.headers);
  for (const [k, v] of Object.entries(auth)) headers.set(k, v);
  let res: Response;
  try {
    res = await fetch(url, { ...rest, headers, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    throw new ConnectorError(p, 0, err instanceof Error ? err.message : String(err));
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ConnectorError(p, res.status, text.slice(0, 500));
  }
  return res;
}

export async function connectorJson<T>(
  p: Provider,
  path: string,
  init: RequestInit & { timeoutMs?: number; json?: unknown } = {},
): Promise<T> {
  const { json, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (json !== undefined) headers.set("content-type", "application/json");
  const res = await connector(p, path, {
    ...rest,
    headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}
