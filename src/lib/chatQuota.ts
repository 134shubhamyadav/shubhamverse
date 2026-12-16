/**
 * Per-device sliding-window Gemini quota tracker for Shubh AI.
 * - Messages 1-15 within 2 hours use Gemini (with Groq fallback on error).
 * - After 15 messages, Shubh AI switches seamlessly to Groq API (unlimited)
 *   so visitors are never blocked from continuing the conversation.
 * - Zero-token verified internal memory answers never consume Gemini quota.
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
  geminiAllowed: boolean;
  usingGroqUnlimited: boolean;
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
  const geminiAllowed = used < DEVICE_AI_LIMIT;

  return {
    allowed: true,
    geminiAllowed,
    usingGroqUnlimited: !geminiAllowed,
    used,
    remaining,
    limit: DEVICE_AI_LIMIT,
    resetInMinutes,
  };
}

export function consumeDeviceQuota(): DeviceQuotaStatus {
  const now = Date.now();
  const valid = readTimestamps(now);
  if (valid.length < DEVICE_AI_LIMIT) {
    valid.push(now);
    writeTimestamps(valid);
  }

  const used = valid.length;
  const remaining = Math.max(0, DEVICE_AI_LIMIT - used);
  const oldest = valid[0];
  const resetMs = oldest ? Math.max(0, DEVICE_WINDOW_MS - (now - oldest)) : 0;
  const resetInMinutes = Math.max(1, Math.ceil(resetMs / 60000));
  const geminiAllowed = used < DEVICE_AI_LIMIT;

  return {
    allowed: true,
    geminiAllowed,
    usingGroqUnlimited: !geminiAllowed,
    used,
    remaining,
    limit: DEVICE_AI_LIMIT,
    resetInMinutes,
  };
}
