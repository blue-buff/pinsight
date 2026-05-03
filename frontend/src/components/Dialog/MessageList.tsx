import { useEffect, useRef } from "react";
import type { Message } from "../../types";
import { StreamingMessage } from "./StreamingMessage";

type Props = { messages: Message[] };

export function MessageList({ messages }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom only if the user is already near the bottom.
  // Prevents hijacking the scroll position while the user is reading earlier
  // content during a stream.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    if (nearBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, messages[messages.length - 1]?.content]);

  return (
    <div
      ref={ref}
      className="scroll-y px-4 py-3 overflow-y-auto flex flex-col gap-3"
      style={{ maxHeight: "min(320px, 40vh)" }}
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
