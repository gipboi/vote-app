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

  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    ctx.textBaseline = "top";
    ctx.font = "14px Arial";
    ctx.fillStyle = "#f60";
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = "#069";
    ctx.fillText("vote-app", 2, 15);
    assets.push(canvas.toDataURL());
  } catch {
    assets.push("canvas-error");
  }

  return await hashString(assets.join("|||"));
}

async function hashString(str) {
  const buffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(str)
  );
  return [...new Uint8Array(buffer)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * ISO week key (Thứ 2 → CN)
 * VD: 2026-W02
 */
export function getCurrentMonthKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * LocalStorage theo tuần
 */
export function hasVotedFromDevice(category) {
  const key = `voted_${category}_${getCurrentWeekKey()}`;
  return localStorage.getItem(key) === "true";
}

export function markDeviceAsVoted(category) {
  const key = `voted_${category}_${getCurrentWeekKey()}`;
  localStorage.setItem(key, "true");
}

export async function getDeviceFingerprintForCategory(category) {
  const fingerprint = await generateDeviceFingerprint();
  return `${category}_${fingerprint}`;
}
