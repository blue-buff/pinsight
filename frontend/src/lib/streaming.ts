import type { Language, Message } from "../types";

type AskBody = {
  lat: number;
  lng: number;
  placeName?: string;
  country?: string;
  region?: string;
  language?: Language;
  messages: Pick<Message, "role" | "content">[];
};

export type StreamHandlers = {
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
};

export async function streamAsk(
  body: AskBody,
  handlers: StreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    handlers.onError(err instanceof Error ? err.message : "network error");
    return;
  }
  if (!res.ok || !res.body) {
    handlers.onError(`server error ${res.status}`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let currentEvent = "message";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const raw of lines) {
        const line = raw.trimEnd();
        if (line === "") {
          currentEvent = "message";
          continue;
        }
        if (line.startsWith("event:")) {
          currentEvent = line.slice(6).trim();
          continue;
        }
        if (line.startsWith("data:")) {
          const payload = line.slice(5).trim();
          if (!payload) continue;
          try {
            const json = JSON.parse(payload);
            if (currentEvent === "delta" && typeof json.text === "string") {
              handlers.onDelta(json.text);
            } else if (currentEvent === "done") {
              handlers.onDone();
              return;
            } else if (currentEvent === "error") {
              handlers.onError(typeof json.message === "string" ? json.message : "unknown error");
              return;
            }
          } catch {
            // skip malformed frame
          }
        }
      }
    }
    handlers.onDone();
  } catch (err) {
    if ((err as { name?: string }).name === "AbortError") return;
    handlers.onError(err instanceof Error ? err.message : "stream error");
  }
}
