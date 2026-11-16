import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Proxies Fish Audio TTS using the token the user typed in the config page (not stored on server).
export const fishTts = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        token: z.string().min(1).max(500),
        voiceId: z.string().max(200),
        text: z.string().min(1).max(200),
        model: z.string().min(1).max(60).regex(/^[a-z0-9.\-]+$/i),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const body: Record<string, unknown> = { text: data.text, format: "mp3" };
    if (data.voiceId.trim()) body["reference_id"] = data.voiceId.trim();
    const res = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.token}`, "Content-Type": "application/json", model: data.model },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const msg = await res.text().catch(() => "");
      return { ok: false as const, error: `Fish Audio ${res.status}: ${msg.slice(0, 200)}` };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { ok: true as const, audio: btoa(bin) };
  });
