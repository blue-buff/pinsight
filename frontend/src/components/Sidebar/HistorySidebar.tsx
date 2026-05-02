import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";
import { useAppStore } from "../../store/useAppStore";
import { HistoryItem } from "./HistoryItem";

const SIDEBAR_WIDTH = 340;

export function HistorySidebar() {
  const open = useAppStore((s) => s.sidebarOpen);
  const pins = useAppStore((s) => s.pins);
  const conversations = useAppStore((s) => s.conversations);
  const closeSidebar = useAppStore((s) => s.closeSidebar);
  const openDialog = useAppStore((s) => s.openDialog);
  const removePin = useAppStore((s) => s.removePin);

  const sorted = useMemo(
    () => [...pins].sort((a, b) => b.createdAt - a.createdAt),
    [pins],
  );

  const onItemClick = (pinId: string) => {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2 + 60;
    openDialog(pinId, { x: cx, y: cy });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: SIDEBAR_WIDTH + 24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: SIDEBAR_WIDTH + 24, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
          className="glass fixed right-4 top-4 bottom-4 z-30 rounded-2xl flex flex-col overflow-hidden"
          style={{ width: SIDEBAR_WIDTH }}
        >
          <div className="px-4 pt-4 pb-3 flex items-center justify-between border-b border-white/8">
            <div>
              <div className="text-[15px] font-semibold text-white tracking-tight">History</div>
              <div className="text-[11px] text-white/45">
                {sorted.length === 0
                  ? "Nothing yet — tap the globe"
                  : `${sorted.length} location${sorted.length === 1 ? "" : "s"}`}
              </div>
            </div>
            <button
              onClick={closeSidebar}
              aria-label="Close history"
              className="h-7 w-7 rounded-full hover:bg-white/10 flex items-center justify-center text-white/70 hover:text-white transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="scroll-y flex-1 overflow-y-auto">
            {sorted.length === 0 ? (
              <div className="px-4 py-10 text-center text-white/45 text-[13px]">
                Click anywhere on the globe to start a conversation about that place.
              </div>
            ) : (
              sorted.map((pin) => (
                <HistoryItem
                  key={pin.id}
                  pin={pin}
                  conversation={conversations[pin.id]}
                  onClick={() => onItemClick(pin.id)}
                  onDelete={(e) => {
                    e.stopPropagation();
                    removePin(pin.id);
                  }}
                />
              ))
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
