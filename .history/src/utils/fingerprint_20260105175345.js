/**
 * Device Fingerprinting Utility
 * Generates a unique identifier based on browser characteristics
 */

export async function generateDeviceFingerprint() {
  const assets = [];

  // User Agent
  assets.push(navigator.userAgent);

  // Screen resolution
  assets.push(`${screen.width}x${screen.height}x${screen.colorDepth}`);

  // Timezone
  assets.push(Intl.DateTimeFormat().resolvedOptions().timeZone);

  // Language
  assets.push(navigator.language);

  // Platform
  assets.push(navigator.platform);

  // Hardware concurrency
  assets.push(navigator.hardwareConcurrency || "unknown");

  // Device memory
  assets.push(navigator.deviceMemory || "unknown");

  // Canvas fingerprint
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    ctx.textBaseline = "top";
    ctx.font = "14px 'Montserrat'";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#f60";
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = "#069";
    ctx.fillText("Hello, world!", 2, 15);
    ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
    ctx.fillText("Hello, world!", 4, 17);
    assets.push(canvas.toDataURL());
  } catch (e) {
    assets.push("canvas-error");
  }

  // WebGL fingerprint
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (gl) {
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugInfo) {
        assets.push(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL));
        assets.push(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
      }
    }
  } catch (e) {
    assets.push("webgl-error");
  }

  // Combine all assets
  const fingerprint = assets.join("|||");

  // Hash the fingerprint
  return await hashString(fingerprint);
}

/**
 * Simple hash function
 */
async function hashString(str) {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Check if device has already voted
 */
export function hasVotedFromDevice(category) {
  const key = `voted_${category}`;
  return localStorage.getItem(key) === "true";
}

/**
 * Mark device as voted
 */
export function markDeviceAsVoted(category) {
  const key = `voted_${category}`;
  localStorage.setItem(key, "true");
}

/**
 * Get device fingerprint for category
 */
export async function getDeviceFingerprintForCategory(category) {
  const fingerprint = await generateDeviceFingerprint();
  return `${category}_${fingerprint}`;
}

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
