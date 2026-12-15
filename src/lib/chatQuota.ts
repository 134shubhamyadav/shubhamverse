/**
 * Per-device sliding-window quota manager for Shubh AI.
 * Persists across all browser tabs on the same device via localStorage
 * so visitors get 15 AI responses per 2 hours while zero-token internal memory
 * responses remain unlimited.
 */

export const DEVICE_AI_LIMIT = 15;
export const DEVICE_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours
const STORAGE_KEY = "shubh_ai_device_quota_v1";

function readTimestamps(now: number): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((ts): ts is number => typeof ts === "number" && Number.isFinite(ts))
      .filter((ts) => now - ts < DEVICE_WINDOW_MS)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

function writeTimestamps(timestamps: number[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(timestamps));
  } catch {
    // ignore private browsing / storage quota errors
  }
}

export interface DeviceQuotaStatus {
  allowed: boolean;
  used: number;
  remaining: number;
  limit: number;
  resetInMinutes: number;
}

export function checkDeviceQuota(): DeviceQuotaStatus {
  const now = Date.now();
  const valid = readTimestamps(now);
  writeTimestamps(valid);

  const used = valid.length;
  const remaining = Math.max(0, DEVICE_AI_LIMIT - used);
  const oldest = valid[0];
  const resetMs = oldest ? Math.max(0, DEVICE_WINDOW_MS - (now - oldest)) : 0;
  const resetInMinutes = Math.max(1, Math.ceil(resetMs / 60000));

  return {
    allowed: used < DEVICE_AI_LIMIT,
    used,
    remaining,
    limit: DEVICE_AI_LIMIT,
    resetInMinutes,
  };
}

export function consumeDeviceQuota(): DeviceQuotaStatus {
  const now = Date.now();
  const valid = readTimestamps(now);
  valid.push(now);
  writeTimestamps(valid);

  const used = valid.length;
  const remaining = Math.max(0, DEVICE_AI_LIMIT - used);
  const oldest = valid[0];
  const resetMs = oldest ? Math.max(0, DEVICE_WINDOW_MS - (now - oldest)) : 0;
  const resetInMinutes = Math.max(1, Math.ceil(resetMs / 60000));

  return {
    allowed: used < DEVICE_AI_LIMIT,
    used,
    remaining,
    limit: DEVICE_AI_LIMIT,
    resetInMinutes,
  };
}
