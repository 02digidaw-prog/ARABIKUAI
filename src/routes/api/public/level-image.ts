import { createFileRoute } from "@tanstack/react-router";

// Serves level background pictures uploaded by the owner (the storage bucket is private).
export const Route = createFileRoute("/api/public/level-image")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const path = new URL(request.url).searchParams.get("path") ?? "";
        if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(path)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("level-images").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        const type = path.endsWith(".png") ? "image/png" : path.endsWith(".webp") ? "image/webp" : "image/jpeg";
        return new Response(data, {
          headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" },
        });
      },
    },
  },
});
