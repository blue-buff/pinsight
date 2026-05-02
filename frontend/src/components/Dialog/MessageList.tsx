import { useEffect, useRef } from "react";
import type { Message } from "../../types";
import { StreamingMessage } from "./StreamingMessage";

type Props = { messages: Message[] };

export function MessageList({ messages }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom while content grows.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, messages.length, messages[messages.length - 1]?.content]);

  return (
    <div
      ref={ref}
      className="scroll-y px-4 py-3 overflow-y-auto flex flex-col gap-3"
      style={{ maxHeight: 320 }}
    >
      {messages.map((m, i) => {
        if (m.role === "user") {
          return (
            <div key={i} className="self-end max-w-[85%] rounded-2xl bg-accent/90 text-white text-[13px] px-3 py-2 shadow-sm">
              {m.content}
            </div>
          );
        }
        return (
          <div key={i} className="self-start max-w-[92%]">
            <StreamingMessage content={m.content} streaming={m.streaming} error={m.error} />
          </div>
        );
      })}
    </div>
  );
}
