import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { MAX_LEVELS, MAX_POINTS, type LevelProgress } from "./progress";
import { ownerPasswordError, safeEqual } from "./owner-auth";
import { normalizeName, nameKey, normalizeAnswer, SECURITY_QUESTIONS, OWNER_RESET_PASSWORD } from "./account";

const ITER = 100_000;
const enc = new TextEncoder();

function b64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function unb64(s: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iter: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256);
}
async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(await pbkdf2(password, salt, ITER))}`;
}
async function verifyPassword(password: string, stored: string) {
  const [, iter, salt, hash] = stored.split("$");
  if (!iter || !salt || !hash) return false;
  const got = b64(await pbkdf2(password, unb64(salt), Number(iter)));
  return safeEqual(got, hash);
}
async function sha256(s: string) {
  return b64(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}
function newToken() {
  return b64(crypto.getRandomValues(new Uint8Array(32)));
}
const delay = () => new Promise((r) => setTimeout(r, 400));

const credSchema = z.object({
  name: z.string().max(60),
  password: z.string().min(6).max(100),
});

export type SessionPlayer = {
  id: string;
  name: string;
  points: number;
  levels: Record<string, LevelProgress>;
};
type AuthResult = { ok: true; token: string; player: SessionPlayer } | { ok: false; error: string };

/** Creates a new learner account. Fails if the name is already taken. */
export const registerPlayer = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    credSchema
      .extend({ question: z.enum(SECURITY_QUESTIONS), answer: z.string().max(60) })
      .parse(input),
  )
  .handler(async ({ data }): Promise<AuthResult> => {
    const name = normalizeName(data.name);
    if (name.length < 2 || name.length > 40) return { ok: false, error: "Nama harus 2–40 huruf." };
    const answer = normalizeAnswer(data.answer);
    if (answer.length < 2) return { ok: false, error: "Jawaban pertanyaan keamanan minimal 2 huruf." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const key = nameKey(name);
    const { data: existing } = await supabaseAdmin.from("players").select("id").eq("name_key", key).maybeSingle();
    if (existing) return { ok: false, error: "Nama ini sudah terpakai, silakan gunakan nama lain." };
    const token = newToken();
    const id = crypto.randomUUID();
    const { error } = await supabaseAdmin.from("players").insert({
      id,
      name,
      name_key: key,
      password_hash: await hashPassword(data.password),
      security_question: data.question,
      security_answer_hash: await hashPassword(answer),
      session_hash: await sha256(token),
      points: 0,
      levels_completed: 0,
      progress: {},
    });
    if (error) {
      console.error("registerPlayer failed", error);
      if (error.code === "23505") return { ok: false, error: "Nama ini sudah terpakai, silakan gunakan nama lain." };
      return { ok: false, error: "Gagal mendaftar. Coba lagi." };
    }
    return { ok: true, token, player: { id, name, points: 0, levels: {} } };
  });

/** Signs in an existing learner and returns their saved progress. */
export const loginPlayer = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => credSchema.extend({ password: z.string().min(1).max(100) }).parse(input))
  .handler(async ({ data }): Promise<AuthResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("players")
      .select("id, name, points, progress, password_hash")
      .eq("name_key", nameKey(normalizeName(data.name)))
      .maybeSingle();
    if (!row || !row.password_hash) {
      await delay();
      return { ok: false, error: "Nama belum terdaftar. Silakan pilih tab Daftar." };
    }
    if (!(await verifyPassword(data.password, row.password_hash))) {
      await delay();
      return { ok: false, error: "Kata sandi salah." };
    }
    const token = newToken();
    await supabaseAdmin.from("players").update({ session_hash: await sha256(token) }).eq("id", row.id);
    return {
      ok: true,
      token,
      player: {
        id: row.id,
        name: row.name,
        points: row.points,
        levels: (row.progress ?? {}) as Record<string, LevelProgress>,
      },
    };
  });

const levelSchema = z.object({
  vocabDone: z.boolean(),
  flashDone: z.boolean(),
  bestScore: z.number().int().min(0).max(100),
  bestCorrect: z.number().int().min(0).max(100),
  passed: z.boolean(),
});
const syncSchema = z.object({
  token: z.string().min(10).max(200),
  points: z.number().int().min(0).max(MAX_POINTS),
  levels: z
    .record(z.string().regex(/^[1-9]\d{0,5}$/), levelSchema)
    .refine((l) => Object.keys(l).length <= MAX_LEVELS * 2, "Terlalu banyak level."),
});

/** Saves the signed-in learner's points and progress. */
export const syncPlayer = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => syncSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const completed = Math.min(MAX_LEVELS, Object.values(data.levels).filter((l) => l.passed).length);
    const { data: rows, error } = await supabaseAdmin
      .from("players")
      .update({
        points: data.points,
        levels_completed: completed,
        progress: data.levels,
        updated_at: new Date().toISOString(),
      })
      .eq("session_hash", await sha256(data.token))
      .select("id");
    if (error) {
      console.error("syncPlayer failed", error);
      return { ok: false as const, expired: false };
    }
    return rows && rows.length ? { ok: true as const, expired: false } : { ok: false as const, expired: true };
  });

/** Ends the session on the server. */
export const logoutPlayer = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ token: z.string().min(10).max(200) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("players").update({ session_hash: null }).eq("session_hash", await sha256(data.token));
    return { ok: true };
  });

export type PublicRankRow = { id: string; name: string; points: number; levels_completed: number };

/** Public leaderboard for learners: only name, points and levels passed. */
export const getPublicLeaderboard = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ players: PublicRankRow[] }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("players")
      .select("id, name, points, levels_completed")
      .not("password_hash", "is", null)
      .order("points", { ascending: false })
      .order("updated_at", { ascending: true })
      .limit(200);
    if (error) console.error("getPublicLeaderboard failed", error);
    return { players: rows ?? [] };
  },
);

export type LeaderboardRow = {
  id: string;
  name: string;
  points: number;
  levels_completed: number;
  updated_at: string;
};

/** Owner-only leaderboard. The password is checked on the server against ADMIN_PASSWORD. */
export const getLeaderboard = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ password: z.string().min(1).max(200) }).parse(input))
  .handler(
    async ({ data }): Promise<{ ok: true; players: LeaderboardRow[] } | { ok: false; error: string }> => {
      const err = await ownerPasswordError(data.password);
      if (err) return { ok: false, error: err };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: rows, error } = await supabaseAdmin
        .from("players")
        .select("id, name, points, levels_completed, updated_at")
        .order("points", { ascending: false })
        .order("updated_at", { ascending: true })
        .limit(500);
      if (error) {
        console.error("getLeaderboard failed", error);
        return { ok: false, error: "Gagal memuat papan peringkat." };
      }
      return { ok: true, players: rows ?? [] };
    },
  );

/** Returns the security question a learner chose, for the "Lupa kata sandi" flow. */
export const getSecurityQuestion = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ name: z.string().max(60) }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true; question: string } | { ok: false; error: string }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("players")
      .select("security_question, security_answer_hash")
      .eq("name_key", nameKey(normalizeName(data.name)))
      .maybeSingle();
    if (!row) return { ok: false, error: "Nama belum terdaftar." };
    if (!row.security_question || !row.security_answer_hash)
      return { ok: false, error: "Akun ini belum punya pertanyaan keamanan. Minta pengelola mereset kata sandimu." };
    return { ok: true, question: row.security_question };
  });

/** Lets a learner set a new password by answering their security question. */
export const resetPasswordWithAnswer = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ name: z.string().max(60), answer: z.string().max(60), password: z.string().min(6).max(100) }).parse(input),
  )
  .handler(async ({ data }): Promise<AuthResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("players")
      .select("id, name, points, progress, security_answer_hash")
      .eq("name_key", nameKey(normalizeName(data.name)))
      .maybeSingle();
    if (!row?.security_answer_hash || !(await verifyPassword(normalizeAnswer(data.answer), row.security_answer_hash))) {
      await delay();
      await delay();
      return { ok: false, error: "Jawaban belum tepat." };
    }
    const token = newToken();
    await supabaseAdmin
      .from("players")
      .update({ password_hash: await hashPassword(data.password), session_hash: await sha256(token) })
      .eq("id", row.id);
    return {
      ok: true,
      token,
      player: { id: row.id, name: row.name, points: row.points, levels: (row.progress ?? {}) as Record<string, LevelProgress> },
    };
  });

/** Owner emergency reset: sets a learner's password to the default and signs them out. */
export const adminResetPlayerPassword = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ password: z.string().min(1).max(200), playerId: z.string().uuid() }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const err = await ownerPasswordError(data.password);
    if (err) return { ok: false, error: err };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("players")
      .update({ password_hash: await hashPassword(OWNER_RESET_PASSWORD), session_hash: null })
      .eq("id", data.playerId);
    if (error) {
      console.error("adminResetPlayerPassword failed", error);
      return { ok: false, error: "Gagal mereset kata sandi." };
    }
    return { ok: true };
  });
