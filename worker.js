export default {
  async fetch(request, env) {
    const allowedOrigin = "https://raycalcou.com";

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": allowedOrigin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    if (request.method !== "POST") {
      return json({ error: "Method Not Allowed" }, 405, allowedOrigin);
    }

    try {
      const formData = await request.formData();
      const audio = formData.get("audio");

      if (!audio || typeof audio === "string") {
        return json({ error: "Missing audio" }, 400, allowedOrigin);
      }

      if (!env.STT_API_KEY) {
        return json({ error: "Missing STT_API_KEY" }, 500, allowedOrigin);
      }

      const upstream = new FormData();
      upstream.append("file", audio, "recitation.webm");
      upstream.append("model", "whisper-1");
      upstream.append("language", "ar");

      const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.STT_API_KEY}`,
        },
        body: upstream,
      });

      if (!res.ok) {
        return json(
          { error: "STT failed", details: (await res.text()).slice(0, 300) },
          502,
          allowedOrigin
        );
      }

      const data = await res.json();
      return json(
        {
          ok: true,
          transcript: (data.text || "").trim(),
          surah: null,
          ayah_from: null,
          ayah_to: null,
          needs_manual_match: true,
        },
        200,
        allowedOrigin
      );
    } catch (e) {
      return json(
        { error: "Worker error", details: e?.message || "Unknown" },
        500,
        allowedOrigin
      );
    }
  },
};

const json = (payload, status, origin) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
    },
  });
