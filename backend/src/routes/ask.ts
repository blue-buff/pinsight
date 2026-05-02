import { Router } from "express";
import { streamDeepseek, type ChatMessage } from "../lib/deepseek.js";
import { buildSystemPrompt, formatLocationContext, type ReplyLanguage } from "../lib/prompt.js";

export const askRouter = Router();

type AskBody = {
  lat: number;
  lng: number;
  placeName?: string;
  country?: string;
  region?: string;
  language?: ReplyLanguage;
  messages: { role: "user" | "assistant"; content: string }[];
};

const VALID_LANGS: ReplyLanguage[] = ["auto", "en", "zh"];

askRouter.post("/", async (req, res) => {
  const body = req.body as Partial<AskBody>;
  if (
    typeof body.lat !== "number" ||
    typeof body.lng !== "number" ||
    !Array.isArray(body.messages) ||
    body.messages.length === 0
  ) {
    res.status(400).json({ error: "lat, lng, and non-empty messages array required" });
    return;
  }

  const language: ReplyLanguage =
    body.language && VALID_LANGS.includes(body.language) ? body.language : "auto";

  const locationContext = formatLocationContext({
    lat: body.lat,
    lng: body.lng,
    placeName: body.placeName,
    country: body.country,
    region: body.region,
  });

  const isFirst = body.messages.length === 1;
  const firstUserContent = body.messages[0].content;
  const composed: ChatMessage[] = [
    { role: "system", content: buildSystemPrompt(language) },
    {
      role: "user",
      content: isFirst
        ? `${locationContext}\n\n${firstUserContent}`
        : `${locationContext}\n\n(initial question) ${firstUserContent}`,
    },
    ...body.messages.slice(1).map((m) => ({ role: m.role, content: m.content })),
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const abort = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) abort.abort();
  });

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  await streamDeepseek(
    composed,
    {
      onDelta: (text) => send("delta", { text }),
      onDone: () => {
        send("done", {});
        res.end();
      },
      onError: (err) => {
        const message = err instanceof Error ? err.message : String(err);
        send("error", { message });
        res.end();
      },
    },
    abort.signal,
  );
});
