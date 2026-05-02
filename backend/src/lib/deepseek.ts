export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type DeepseekStreamCallbacks = {
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (err: unknown) => void;
};

export async function streamDeepseek(
  messages: ChatMessage[],
  cb: DeepseekStreamCallbacks,
  signal?: AbortSignal,
) {
  const baseURL = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1";
  const apiKey = process.env.DEEPSEEK_API_KEY;
  const model = process.env.DEEPSEEK_MODEL || "deepseek-chat";
  if (!apiKey) {
    cb.onError(new Error("DEEPSEEK_API_KEY is not set"));
    return;
  }

  const body = {
    model,
    messages,
    stream: true,
    thinking: { type: "disabled" },
    temperature: 0.7,
  };

  let res: Response;
  try {
    res = await fetch(`${baseURL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    cb.onError(err);
    return;
  }

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    cb.onError(new Error(`DeepSeek API error ${res.status}: ${text}`));
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") {
          cb.onDone();
          return;
        }
        try {
          const json = JSON.parse(payload) as {
            choices?: { delta?: { content?: string } }[];
          };
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) cb.onDelta(delta);
        } catch {
          // ignore unparseable keepalive frames
        }
      }
    }
    cb.onDone();
  } catch (err) {
    cb.onError(err);
  }
}
