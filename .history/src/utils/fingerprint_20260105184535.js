/**
 * Device Fingerprinting Utility
 */

export async function generateDeviceFingerprint() {
  const assets = [];

  assets.push(navigator.userAgent);
  assets.push(`${screen.width}x${screen.height}x${screen.colorDepth}`);
  assets.push(Intl.DateTimeFormat().resolvedOptions().timeZone);
  assets.push(navigator.language);
  assets.push(navigator.platform);
  assets.push(navigator.hardwareConcurrency || "unknown");
  assets.push(navigator.deviceMemory || "unknown");

  const fingerprint = assets.join("|||");
  return await hashString(fingerprint);
}

async function hashString(str) {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hashBuffer)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Key theo THÁNG thực (YYYY-MM)
 */
export function getCurrentMonthKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`; // VD: 2026-01
}

/**
 * Fingerprint theo category + tháng
 */
export async function getDeviceFingerprintForCategory(category) {
  const fingerprint = await generateDeviceFingerprint();
  const monthKey = getCurrentMonthKey();
  return `${category}_${fingerprint}_${monthKey}`;
}

/**
 * Local storage check
 */
export function hasVotedFromDevice(category) {
  const key = `voted_${category}_${getCurrentMonthKey()}`;
  return localStorage.getItem(key) === "true";
}

export function markDeviceAsVoted(category) {
  const key = `voted_${category}_${getCurrentMonthKey()}`;
  localStorage.setItem(key, "true");
}

export async function generateDeviceFingerprint() {
  const raw = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ].join("|||");

  const data = new TextEncoder().encode(raw);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function getDeviceFingerprintForCategory(category) {
  const fp = await generateDeviceFingerprint();
  return `${category}_${fp}`;
}

export function getCurrentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
