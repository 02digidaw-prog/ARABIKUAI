import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { publishProblems, type LevelData } from "./levels";
import { MAX_LEVELS } from "./progress";
import { ownerPasswordError } from "./owner-auth";
import { VOICE_KEYS } from "./voices";

const COLUMNS = "id, position, published, title, arabic, tagline, intro, image, vocab, dialog, characters";

function publicClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/** Published levels for learners, in map order. */
export const getPublishedLevels = createServerFn({ method: "GET" }).handler(async (): Promise<LevelData[]> => {
  const { data, error } = await publicClient().from("levels").select(COLUMNS).order("position");
  if (error) {
    console.error("getPublishedLevels failed", error);
    throw new Error("Gagal memuat level.");
  }
  return (data ?? []) as unknown as LevelData[];
});

/* ------------------------------- Owner only ------------------------------- */

const pw = z.string().min(1).max(200);
const text = (max: number) => z.string().max(max).transform((s) => s.trim());
const imageRef = (msg: string) =>
  z
    .string()
    .max(600)
    .regex(/^(preset:[a-z]+|upload:[a-f0-9-]{36}\.(jpg|png|webp)|https:\/\/\S+)$/, msg);
const character = z.object({ name: text(30).pipe(z.string().min(1, "Nama tokoh wajib diisi.")), avatar: imageRef("Gambar tokoh tidak valid."), voice: z.enum(VOICE_KEYS) });
const levelInput = z.object({
  id: z.number().int().positive().optional(),
  published: z.boolean(),
  title: text(60),
  arabic: text(80),
  tagline: text(140),
  intro: text(800),
  image: imageRef("Latar tidak valid."),
  characters: z.object({ A: character, B: character }),
  vocab: z
    .array(
      z.object({
        ar: text(80),
        latin: text(60),
        meaning: text(60),
        emoji: text(16),
        samain: z.array(z.object({ word: text(40), story: text(140) })).max(4),
      }),
    )
    .max(40),
  dialog: z
    .array(z.object({ speaker: z.enum(["A", "B"]), ar: text(240), id: text(240) }))
    .max(30),
});
export type LevelInput = z.input<typeof levelInput>;

type Fail = { ok: false; error: string };

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** All levels, including drafts. */
export const adminListLevels = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ password: pw }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true; levels: LevelData[] } | Fail> => {
    const err = await ownerPasswordError(data.password);
    if (err) return { ok: false, error: err };
    const { data: rows, error } = await (await admin()).from("levels").select(COLUMNS).order("position");
    if (error) {
      console.error("adminListLevels failed", error);
      return { ok: false, error: "Gagal memuat level." };
    }
    return { ok: true, levels: (rows ?? []) as unknown as LevelData[] };
  });

/** Creates (no id) or updates a level. Publishing requires the minimum content. */
export const adminSaveLevel = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ password: pw, level: levelInput }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true; level: LevelData } | Fail> => {
    const err = await ownerPasswordError(data.password);
    if (err) return { ok: false, error: err };
    const { id, ...fields } = data.level;
    fields.vocab = fields.vocab.map((v) => ({ ...v, samain: v.samain.filter((s) => s.word) }));
    fields.dialog = fields.dialog.filter((d) => d.ar);
    if (fields.published) {
      const problems = publishProblems(fields);
      if (problems.length) return { ok: false, error: problems.join(" ") };
    }
    const db = await admin();
    if (id) {
      const { data: row, error } = await db
        .from("levels")
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(COLUMNS)
        .single();
      if (error || !row) {
        console.error("adminSaveLevel update failed", error);
        return { ok: false, error: "Gagal menyimpan level." };
      }
      return { ok: true, level: row as unknown as LevelData };
    }
    const { data: all } = await db.from("levels").select("id, position");
    if ((all?.length ?? 0) >= MAX_LEVELS) return { ok: false, error: `Maksimal ${MAX_LEVELS} level.` };
    const nextId = Math.max(0, ...(all ?? []).map((r) => r.id)) + 1;
    const nextPos = Math.max(0, ...(all ?? []).map((r) => r.position)) + 1;
    const { data: row, error } = await db
      .from("levels")
      .insert({ ...fields, id: nextId, position: nextPos })
      .select(COLUMNS)
      .single();
    if (error || !row) {
      console.error("adminSaveLevel insert failed", error);
      return { ok: false, error: "Gagal membuat level." };
    }
    return { ok: true, level: row as unknown as LevelData };
  });

export const adminDeleteLevel = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ password: pw, id: z.number().int().positive() }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true } | Fail> => {
    const err = await ownerPasswordError(data.password);
    if (err) return { ok: false, error: err };
    const { error } = await (await admin()).from("levels").delete().eq("id", data.id);
    if (error) {
      console.error("adminDeleteLevel failed", error);
      return { ok: false, error: "Gagal menghapus level." };
    }
    return { ok: true };
  });

/** Moves a level one place up (-1) or down (+1) on the map. */
export const adminMoveLevel = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ password: pw, id: z.number().int().positive(), dir: z.union([z.literal(-1), z.literal(1)]) }).parse(input),
  )
  .handler(async ({ data }): Promise<{ ok: true } | Fail> => {
    const err = await ownerPasswordError(data.password);
    if (err) return { ok: false, error: err };
    const db = await admin();
    const { data: all } = await db.from("levels").select("id, position").order("position");
    const list = all ?? [];
    const i = list.findIndex((r) => r.id === data.id);
    const j = i + data.dir;
    if (i < 0 || j < 0 || j >= list.length) return { ok: true };
    const a = list[i]!;
    const b = list[j]!;
    const r1 = await db.from("levels").update({ position: b.position }).eq("id", a.id);
    const r2 = await db.from("levels").update({ position: a.position }).eq("id", b.id);
    if (r1.error || r2.error) {
      console.error("adminMoveLevel failed", r1.error ?? r2.error);
      return { ok: false, error: "Gagal memindahkan level." };
    }
    return { ok: true };
  });

/** Stores a background picture (already resized in the browser) and returns its image value. */
export const adminUploadImage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        password: pw,
        type: z.enum(["image/jpeg", "image/png", "image/webp"]),
        base64: z.string().min(10).max(7_000_000),
      })
      .parse(input),
  )
  .handler(async ({ data }): Promise<{ ok: true; image: string } | Fail> => {
    const err = await ownerPasswordError(data.password);
    if (err) return { ok: false, error: err };
    const ext = data.type === "image/png" ? "png" : data.type === "image/webp" ? "webp" : "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const bytes = Uint8Array.from(atob(data.base64), (c) => c.charCodeAt(0));
    const { error } = await (await admin()).storage
      .from("level-images")
      .upload(path, bytes, { contentType: data.type, upsert: false });
    if (error) {
      console.error("adminUploadImage failed", error);
      return { ok: false, error: "Gagal mengunggah gambar." };
    }
    return { ok: true, image: `upload:${path}` };
  });
