import { createFileRoute } from "@tanstack/react-router";
import { getVoice } from "@/lib/voices";

const GATEWAY = "https://ai.gateway.lovable.dev";
const TTS_MODEL = "google/gemini-3.1-flash-tts-preview";

// Returns a short WAV clip pronouncing the given Arabic text in the chosen character voice.
export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => null)) as { text?: unknown; voice?: unknown } | null;
        const text = typeof body?.text === "string" ? body.text.trim() : "";
        const voice = getVoice(typeof body?.voice === "string" ? body.voice : undefined);
        if (!text || text.length > 300 || !/[\u0600-\u06FF]/.test(text)) {
          return Response.json({ error: "Teks tidak valid." }, { status: 400 });
        }
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return Response.json({ error: "Layanan suara belum siap." }, { status: 500 });

        const upstream = await fetch(`${GATEWAY}/v1/audio/speech`, {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: TTS_MODEL,
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `Read the following Arabic text aloud clearly and slowly, ${voice.style}, in Modern Standard Arabic with full vowels. Say only the text: ${text}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice.voiceName } } },
            },
            stream_format: "audio",
          }),
        });

        if (!upstream.ok) {
          const detail = await upstream.text().catch(() => "");
          console.error("TTS failed", upstream.status, detail.slice(0, 500));
          const message =
            upstream.status === 429
              ? "Terlalu banyak permintaan suara, coba lagi sebentar."
              : upstream.status === 402
                ? "Kredit AI habis, suara sementara tidak tersedia."
                : "Suara tidak dapat diputar saat ini.";
          return Response.json({ error: message }, { status: upstream.status });
        }

        return new Response(upstream.body, {
          status: 200,
          headers: {
            "Content-Type": upstream.headers.get("content-type") ?? "audio/wav",
            "Cache-Control": "no-cache",
          },
        });
      },
    },
  },
});
