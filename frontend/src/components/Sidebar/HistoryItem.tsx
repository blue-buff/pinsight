import type { Conversation, Pin } from "../../types";

type Props = {
  pin: Pin;
  conversation?: Conversation;
  onClick: () => void;
  onDelete: (e: React.MouseEvent) => void;
};

function preview(conv?: Conversation): string {
  if (!conv) return "—";
  const firstAssistant = conv.messages.find((m) => m.role === "assistant" && m.content.trim());
  if (firstAssistant) {
    const text = firstAssistant.content.replace(/\s+/g, " ").trim();
    return text.length > 90 ? text.slice(0, 90) + "…" : text;
  }
  return "Awaiting response…";
}

function formatLatLng(lat: number, lng: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lng).toFixed(2)}°${ew}`;
}

function formatTime(ts: number): string {
  const diff = Date.now() - ts;
  const day = 86400000;
  if (diff < 60_000) return "just now";
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < day) return `${Math.floor(diff / 3600_000)}h`;
  if (diff < day * 7) return `${Math.floor(diff / day)}d`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function HistoryItem({ pin, conversation, onClick, onDelete }: Props) {
  const title = pin.placeName || formatLatLng(pin.lat, pin.lng);
  const sub = [pin.region, pin.country].filter(Boolean).join(", ");

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      className="w-full text-left px-4 py-3 hover:bg-white/5 transition-colors group flex flex-col gap-1 border-b border-white/5 cursor-pointer outline-none focus-visible:bg-white/8"
    >
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-[13.5px] font-semibold text-white truncate">{title}</div>
          {sub && <div className="text-[11px] text-white/45 truncate">{sub}</div>}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10.5px] text-white/40 tabular-nums">{formatTime(pin.createdAt)}</span>
          <button
            onClick={onDelete}
            aria-label="Delete pin"
            className="opacity-0 group-hover:opacity-100 transition-opacity h-5 w-5 rounded-full hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white"
          >
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
      <div className="text-[12px] text-white/55 leading-snug line-clamp-2">{preview(conversation)}</div>
    </div>
  );
}
