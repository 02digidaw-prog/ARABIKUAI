// Owner password check against the ADMIN_PASSWORD secret. Only call from server handlers.
const enc = new TextEncoder();

export function safeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const len = Math.max(x.length, y.length);
  for (let i = 0; i < len; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** Returns an error message, or null when the password matches. */
export async function ownerPasswordError(password: string): Promise<string | null> {
  const expected = process.env["ADMIN_PASSWORD"]?.trim();
  if (!expected) return "Kata sandi pemilik belum diatur.";
  if (!safeEqual(password.trim(), expected)) {
    await new Promise((r) => setTimeout(r, 600));
    return "Kata sandi salah.";
  }
  return null;
}
