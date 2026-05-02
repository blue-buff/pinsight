import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { streamAsk } from "../../lib/streaming";
import { useAppStore } from "../../store/useAppStore";
import type { Language, Message, Pin } from "../../types";
import { placeDialog } from "./DialogPositioner";
import { MessageInput } from "./MessageInput";
import { MessageList } from "./MessageList";

const DIALOG_WIDTH = 380;
const INITIAL_PROMPT = "Tell me about this place.";

function formatLatLng(lat: number, lng: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}° ${ns}, ${Math.abs(lng).toFixed(2)}° ${ew}`;
}

function pinTitle(pin: Pin): { primary: string; secondary?: string } {
  if (pin.placeName) {
    const secondary = [pin.region, pin.country].filter(Boolean).join(", ") || undefined;
    return { primary: pin.placeName, secondary };
  }
  return { primary: formatLatLng(pin.lat, pin.lng), secondary: pin.country };
}

function buildHistoryPayload(pin: Pin, messages: Message[], language: Language) {
  return {
    lat: pin.lat,
    lng: pin.lng,
    placeName: pin.placeName,
    country: pin.country,
    region: pin.region,
    language,
    messages: messages
      .filter((m) => !m.streaming)
      .map((m) => ({ role: m.role, content: m.content })),
  };
}

export function ConversationDialog() {
  const activePinId = useAppStore((s) => s.activePinId);
  const anchor = useAppStore((s) => s.activeAnchor);
  const pins = useAppStore((s) => s.pins);
  const conversations = useAppStore((s) => s.conversations);
  const isStreaming = useAppStore((s) => s.isStreaming);
  const closeDialog = useAppStore((s) => s.closeDialog);
  const appendUserMessage = useAppStore((s) => s.appendUserMessage);
  const startAssistantMessage = useAppStore((s) => s.startAssistantMessage);
  const appendChunk = useAppStore((s) => s.appendChunk);
  const finishStreaming = useAppStore((s) => s.finishStreaming);

  const dialogRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [viewport, setViewport] = useState({
    w: window.innerWidth,
    h: window.innerHeight,
  });
  const abortRef = useRef<AbortController | null>(null);
  const initiatedFor = useRef<string | null>(null);

  const pin = useMemo(
    () => (activePinId ? pins.find((p) => p.id === activePinId) ?? null : null),
    [activePinId, pins],
  );
  const conv = activePinId ? conversations[activePinId] : undefined;
  const messages = conv?.messages ?? [];

  // Track viewport.
  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Measure dialog size only when it actually changes. Using ResizeObserver
  // avoids running a layout-reading effect on every render (which would force
  // a sync reflow per streamed chunk).
  useEffect(() => {
    if (!activePinId) {
      setSize({ w: 0, h: 0 });
      return;
    }
    const el = dialogRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const cur = dialogRef.current;
      if (!cur) return;
      const w = cur.offsetWidth;
      const h = cur.offsetHeight;
      setSize((prev) =>
        Math.abs(w - prev.w) > 1 || Math.abs(h - prev.h) > 1 ? { w, h } : prev,
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [activePinId]);

  // Outside click closes.
  useEffect(() => {
    if (!activePinId) return;
    function onPointerDown(e: PointerEvent) {
      const t = e.target as Node | null;
      const dialogEl = dialogRef.current;
      if (!dialogEl || !t) return;
      if (!dialogEl.contains(t)) {
        // Don't close if clicking the pin marker itself (it'll reopen the same dialog).
        const pinEl = (t as HTMLElement).closest?.(".pin-marker");
        if (pinEl) return;
        closeDialog();
      }
    }
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [activePinId, closeDialog]);

  // Kick off initial AI ask once per pin.
  useEffect(() => {
    if (!pin) {
      initiatedFor.current = null;
      return;
    }
    if (initiatedFor.current === pin.id) return;
    if ((conversations[pin.id]?.messages?.length ?? 0) > 0) {
      initiatedFor.current = pin.id;
      return;
    }
    initiatedFor.current = pin.id;
    void sendMessage(INITIAL_PROMPT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin?.id]);

  // Cancel in-flight stream when closing.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [activePinId]);

  async function sendMessage(content: string) {
    if (!pin) return;
    const pinId = pin.id;
    appendUserMessage(pinId, content);
    startAssistantMessage(pinId);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const latest = useAppStore.getState().conversations[pinId]?.messages ?? [];
    const livePin = useAppStore.getState().pins.find((p) => p.id === pinId) ?? pin;
    const lang = useAppStore.getState().language;
    await streamAsk(
      buildHistoryPayload(livePin, latest, lang),
      {
        onDelta: (text) => appendChunk(pinId, text),
        onDone: () => finishStreaming(pinId),
        onError: (msg) => finishStreaming(pinId, msg),
      },
      ctrl.signal,
    );
  }

  const placement = useMemo(() => {
    if (!anchor) {
      return { left: 0, top: 0, arrowSide: "top" as const, arrowOffsetX: 16, ready: false };
    }
    return placeDialog({
      anchor,
      viewport,
      size: { w: size.w || DIALOG_WIDTH, h: size.h },
      gap: 16,
    });
  }, [anchor, viewport, size]);

  return (
    <AnimatePresence>
      {pin && (
        <motion.div
          ref={dialogRef}
          key={pin.id}
          initial={{ opacity: 0, scale: 0.96, y: placement.arrowSide === "top" ? -6 : 6 }}
          animate={{
            opacity: placement.ready ? 1 : 0,
            scale: placement.ready ? 1 : 0.96,
            y: 0,
          }}
          exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.16 } }}
          transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
          className="glass rounded-2xl shadow-glass z-40 fixed flex flex-col overflow-hidden"
          style={{
            width: DIALOG_WIDTH,
            left: placement.left,
            top: placement.top,
          }}
        >
          {/* arrow */}
          <div
            aria-hidden
            className="absolute w-3 h-3 rotate-45 glass border-white/10"
            style={{
              left: placement.arrowOffsetX - 6,
              ...(placement.arrowSide === "top"
                ? { top: -6, borderRight: "none", borderBottom: "none" }
                : { bottom: -6, borderLeft: "none", borderTop: "none" }),
            }}
          />

          {/* header */}
          <DialogHeader pin={pin} onClose={closeDialog} />

          {/* messages */}
          <MessageList messages={messages} />

          {/* input */}
          <MessageInput
            disabled={isStreaming}
            onSend={(text) => void sendMessage(text)}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DialogHeader({ pin, onClose }: { pin: Pin; onClose: () => void }) {
  const { primary, secondary } = pinTitle(pin);
  return (
    <div className="px-4 pt-3.5 pb-2.5 flex items-start gap-2 border-b border-white/8">
      <div className="flex-1 min-w-0">
        <div className="text-[14.5px] font-semibold text-white tracking-tight truncate">
          {primary}
        </div>
        <div className="text-[11.5px] text-white/55 truncate">
          {secondary || formatLatLng(pin.lat, pin.lng)}
        </div>
      </div>
      <button
        onClick={onClose}
        aria-label="Close"
        className="shrink-0 h-7 w-7 rounded-full hover:bg-white/10 flex items-center justify-center text-white/70 hover:text-white transition-colors"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
          <path
            d="M2 2l8 8M10 2l-8 8"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}
