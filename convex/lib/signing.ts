// HMAC signing for the n8n integration, same scheme both directions:
//
//   x-lendloop-timestamp: <unix seconds>
//   x-lendloop-signature: sha256=<hex hmac of "<timestamp>.<METHOD>.<path>.<raw body>">
//
// method + path are inside the signature so a signed GET for one endpoint
// can't be replayed against another one. timestamp limits replay to a few minutes

export const MAX_SKEW_SECONDS = 300;

const enc = new TextEncoder();

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function canonical(ts: string, method: string, path: string, body: string) {
  return `${ts}.${method.toUpperCase()}.${path}.${body}`;
}

export async function signRequest(secret: string, method: string, path: string, body: string, now = Date.now()) {
  const ts = Math.floor(now / 1000).toString();
  const hex = await hmacHex(secret, canonical(ts, method, path, body));
  return { "x-lendloop-timestamp": ts, "x-lendloop-signature": `sha256=${hex}` };
}

// constant time compare, dont leak how many chars matched
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyRequest(
  secret: string,
  req: { method: string; path: string; body: string; timestamp: string | null; signature: string | null },
  now = Date.now(),
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!req.timestamp || !req.signature) return { ok: false, reason: "missing signature headers" };
  const ts = Number(req.timestamp);
  if (!Number.isFinite(ts)) return { ok: false, reason: "bad timestamp" };
  if (Math.abs(now / 1000 - ts) > MAX_SKEW_SECONDS) return { ok: false, reason: "timestamp too old" };

  const expected = "sha256=" + (await hmacHex(secret, canonical(req.timestamp, req.method, req.path, req.body)));
  if (!safeEqual(expected, req.signature)) return { ok: false, reason: "bad signature" };
  return { ok: true };
}
