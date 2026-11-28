<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Arabiku AI)

- Game rules (pass score, points, unlocking) live only in `src/lib/progress.ts` as pure functions with tests in `src/lib/progress.test.ts`; UI never recomputes them. Why: one tested source of truth.
- Learner accounts are name + password handled by our own server functions (`registerPlayer`/`loginPlayer` in `src/lib/players.functions.ts`): PBKDF2 password hash and a hashed session token in `players`, token + progress cached in localStorage (`src/lib/player-store.ts`), progress synced via `syncPlayer`. Why: the owner wants name-based login without email, so built-in email auth does not fit.
- The `players` table has RLS on with no policies; only server functions touch it through the admin client. Why: there is no user auth, so the browser must never read or write it directly.
- The public learner leaderboard (`getPublicLeaderboard`) exposes only name, points and levels; the full owner leaderboard is gated by the `ADMIN_PASSWORD` secret, checked server-side in `getLeaderboard`. Why: simple owner auth without user accounts.
- Lesson content lives in the `levels` table (public SELECT of published rows only); learners load it via `getPublishedLevels` + `levelsQuery`, and the owner edits it through password-checked `admin*` server functions in `src/lib/levels.functions.ts`. Types, preset backgrounds and publish rules are in `src/lib/levels.ts`. Why: the owner edits and creates levels without code changes.
- A level's `id` is stable (URLs, saved progress); map order comes from `position`, so unlock rules take the ordered id list. Why: reordering or deleting levels must not shift learners' progress.
- Owner-uploaded backgrounds go to the private `level-images` bucket (public buckets are blocked) and are served by `/api/public/level-image`. Why: images must load for every learner without making storage public.
- Arabic pronunciation goes through the `/api/tts` server route (AI gateway, WAV) with a voice key from `src/lib/voices.ts`, cached per voice + text in the browser, with browser speech as fallback. Why: device Arabic voices are often missing, and each character needs its own voice.
- Each level stores its two characters (name, avatar, voice) in `levels.characters`; preset stickers and defaults live in `src/lib/characters.ts`, and readers go through `normalizeCast`. Uploaded avatars reuse the private `level-images` bucket. Why: the owner picks or uploads characters and voices per level without code changes.
