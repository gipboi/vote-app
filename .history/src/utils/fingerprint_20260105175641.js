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

  // Canvas fingerprint
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    ctx.textBaseline = "top";
    ctx.font = "14px Arial";
    ctx.fillStyle = "#f60";
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = "#069";
    ctx.fillText("Hello, world!", 2, 15);
    assets.push(canvas.toDataURL());
  } catch {
    assets.push("canvas-error");
  }

  const fingerprint = assets.join("|||");
  return await hashString(fingerprint);
}

async function hashString(str) {
  const data = new TextEncoder().encode(str);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * ISO week key (Thứ 2 là đầu tuần)
 * Ví dụ: 2026-W02
 */
export function getCurrentWeekKey() {
  const now = new Date();
  const date = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
  const dayNum = date.getUTCDay() || 7;

  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);

  return `${date.getUTCFullYear()}-W${weekNo}`;
}

export function hasVotedThisWeek(category) {
  const weekKey = getCurrentWeekKey();
  return localStorage.getItem(`voted_${category}_${weekKey}`) === "true";
}

export function markVotedThisWeek(category) {
  const weekKey = getCurrentWeekKey();
  localStorage.setItem(`voted_${category}_${weekKey}`, "true");
}
