/**
 * Optional anonymous community leaderboard backed by Supabase RPCs.
 *
 * This module deliberately does not depend on the drink catalog or the
 * Supabase SDK. When the two public environment variables are absent it stays
 * in local-demo mode and never performs a network request.
 */

export type CommunityBackendMode = "supabase" | "local-demo";

export interface CommunityLeaderboardEntry {
  drinkId: string;
  /** Total accepted calls across all days. */
  callCount: number;
  /** Number of distinct anonymous browser installations that called. */
  supporterCount: number;
  /** Calls in the latest 7 days minus calls in the preceding 7 days. */
  trend: number;
}

export type CommunityLeaderboardResult =
  | {
      mode: "supabase";
      entries: CommunityLeaderboardEntry[];
    }
  | {
      mode: "local-demo";
      entries: CommunityLeaderboardEntry[];
      reason: "not-configured";
    };

export interface CastCommunityCallInput {
  /** Stable catalog identifier, not a drink-history record. */
  drinkId: string;
  /** Random opaque ID persisted only by this browser, preferably a UUID. */
  deviceId: string;
}

export type CommunityCallResult =
  | {
      mode: "supabase";
      accepted: boolean;
      alreadyCalledToday: boolean;
      entry: CommunityLeaderboardEntry;
    }
  | {
      mode: "local-demo";
      accepted: false;
      alreadyCalledToday: false;
      reason: "not-configured";
    };

export interface CommunityBackendStatus {
  mode: CommunityBackendMode;
  configured: boolean;
}

declare global {
  interface ImportMetaEnv {
    readonly VITE_SUPABASE_URL?: string;
    readonly VITE_SUPABASE_ANON_KEY?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}

interface LeaderboardRpcRow {
  drink_id?: unknown;
  call_count?: unknown;
  supporter_count?: unknown;
  trend?: unknown;
}

interface CastCallRpcRow extends LeaderboardRpcRow {
  accepted?: unknown;
  already_called_today?: unknown;
}

const MAX_LEADERBOARD_LIMIT = 500;
const DEFAULT_LEADERBOARD_LIMIT = 100;
const REQUEST_TIMEOUT_MS = 8_000;

const supabaseUrl = readEnvString(import.meta.env.VITE_SUPABASE_URL)?.replace(/\/+$/, "");
const supabaseAnonKey = readEnvString(import.meta.env.VITE_SUPABASE_ANON_KEY);
const isConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function getCommunityBackendStatus(): CommunityBackendStatus {
  return isConfigured
    ? { mode: "supabase", configured: true }
    : { mode: "local-demo", configured: false };
}

export async function fetchCommunityLeaderboard(
  limit = DEFAULT_LEADERBOARD_LIMIT,
): Promise<CommunityLeaderboardResult> {
  if (!isConfigured) {
    return { mode: "local-demo", entries: [], reason: "not-configured" };
  }

  const normalizedLimit = normalizeLimit(limit);
  const payload = await callRpc("community_leaderboard", { p_limit: normalizedLimit });

  if (!Array.isArray(payload)) {
    throw new CommunityBackendError("The leaderboard RPC returned an invalid response.");
  }

  return {
    mode: "supabase",
    entries: payload.map((row) => parseLeaderboardRow(asObject(row))),
  };
}

export async function castCommunityCall(
  input: CastCommunityCallInput,
): Promise<CommunityCallResult> {
  if (!isConfigured) {
    return {
      mode: "local-demo",
      accepted: false,
      alreadyCalledToday: false,
      reason: "not-configured",
    };
  }

  const drinkId = validateOpaqueId(input.drinkId, "drinkId", 1, 128);
  const deviceId = validateOpaqueId(input.deviceId, "deviceId", 8, 256);
  const payload = await callRpc("cast_community_call", {
    p_drink_id: drinkId,
    p_device_id: deviceId,
  });

  if (!Array.isArray(payload) || payload.length !== 1) {
    throw new CommunityBackendError("The call RPC returned an invalid response.");
  }

  const row = asObject(payload[0]) as CastCallRpcRow;
  if (typeof row.accepted !== "boolean" || typeof row.already_called_today !== "boolean") {
    throw new CommunityBackendError("The call RPC returned an invalid status.");
  }

  return {
    mode: "supabase",
    accepted: row.accepted,
    alreadyCalledToday: row.already_called_today,
    entry: parseLeaderboardRow(row),
  };
}

export class CommunityBackendError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "CommunityBackendError";
    this.status = status;
  }
}

async function callRpc(functionName: string, body: Record<string, unknown>): Promise<unknown> {
  // Narrowing through isConfigured does not narrow module-level strings.
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new CommunityBackendError("The community backend is not configured.");
  }

  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${functionName}`, {
      method: "POST",
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new CommunityBackendError(
        `Community backend request failed with HTTP ${response.status}.`,
        response.status,
      );
    }

    return (await response.json()) as unknown;
  } catch (error) {
    if (error instanceof CommunityBackendError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new CommunityBackendError("Community backend request timed out.");
    }
    throw new CommunityBackendError("Community backend request failed.");
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

function parseLeaderboardRow(row: LeaderboardRpcRow): CommunityLeaderboardEntry {
  if (typeof row.drink_id !== "string" || row.drink_id.length === 0) {
    throw new CommunityBackendError("The community backend returned an invalid drink ID.");
  }

  return {
    drinkId: row.drink_id,
    callCount: parseInteger(row.call_count, "call_count", false),
    supporterCount: parseInteger(row.supporter_count, "supporter_count", false),
    trend: parseInteger(row.trend, "trend", true),
  };
}

function parseInteger(value: unknown, fieldName: string, allowNegative: boolean): number {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^-?\d+$/.test(value)
        ? Number(value)
        : Number.NaN;

  if (!Number.isSafeInteger(parsed) || (!allowNegative && parsed < 0)) {
    throw new CommunityBackendError(`The community backend returned an invalid ${fieldName}.`);
  }

  return parsed;
}

function asObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new CommunityBackendError("The community backend returned an invalid row.");
  }
  return value as Record<string, unknown>;
}

function normalizeLimit(limit: number): number {
  if (!Number.isFinite(limit)) {
    throw new RangeError("Leaderboard limit must be a finite number.");
  }
  return Math.min(MAX_LEADERBOARD_LIMIT, Math.max(1, Math.trunc(limit)));
}

function validateOpaqueId(value: string, name: string, minLength: number, maxLength: number): string {
  if (typeof value !== "string") {
    throw new TypeError(`${name} must be a string.`);
  }

  const normalized = value.trim();
  if (
    normalized.length < minLength ||
    normalized.length > maxLength ||
    hasControlCharacter(normalized)
  ) {
    throw new TypeError(`${name} is invalid.`);
  }
  return normalized;
}

function hasControlCharacter(value: string): boolean {
  return Array.from(value).some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 31 || codePoint === 127;
  });
}

function readEnvString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
