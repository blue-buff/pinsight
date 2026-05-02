import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { Anchor, Conversation, Language, Message, Pin } from "../types";
import { loadPersisted, savePersisted } from "../lib/storage";

interface AppState {
  pins: Pin[];
  conversations: Record<string, Conversation>;
  activePinId: string | null;
  activeAnchor: Anchor | null;
  sidebarOpen: boolean;
  isStreaming: boolean;
  language: Language;
  hydrated: boolean;

  hydrate: () => void;
  addPin: (pin: Pin) => void;
  enrichPin: (id: string, data: Partial<Pin>) => void;
  removePin: (id: string) => void;
  openDialog: (pinId: string, anchor: Anchor) => void;
  closeDialog: () => void;
  setAnchor: (anchor: Anchor | null) => void;
  appendUserMessage: (pinId: string, content: string) => void;
  startAssistantMessage: (pinId: string) => void;
  appendChunk: (pinId: string, text: string) => void;
  finishStreaming: (pinId: string, error?: string) => void;
  toggleSidebar: () => void;
  closeSidebar: () => void;
  setSidebar: (open: boolean) => void;
  setLanguage: (lang: Language) => void;
}

export const useAppStore = create<AppState>()(
  subscribeWithSelector((set, get) => ({
    pins: [],
    conversations: {},
    activePinId: null,
    activeAnchor: null,
    sidebarOpen: false,
    isStreaming: false,
    language: "auto",
    hydrated: false,

    hydrate: () => {
      if (get().hydrated) return;
      const persisted = loadPersisted();
      if (persisted) {
        set({
          pins: persisted.pins,
          conversations: persisted.conversations,
          language: persisted.language ?? "auto",
          hydrated: true,
        });
      } else {
        set({ hydrated: true });
      }
    },

    addPin: (pin) =>
      set((s) => ({
        pins: [...s.pins, pin],
        conversations: {
          ...s.conversations,
          [pin.id]: { pinId: pin.id, messages: [] },
        },
      })),

    enrichPin: (id, data) =>
      set((s) => ({
        pins: s.pins.map((p) => (p.id === id ? { ...p, ...data } : p)),
      })),

    removePin: (id) =>
      set((s) => {
        const { [id]: _drop, ...rest } = s.conversations;
        return {
          pins: s.pins.filter((p) => p.id !== id),
          conversations: rest,
          activePinId: s.activePinId === id ? null : s.activePinId,
        };
      }),

    openDialog: (pinId, anchor) =>
      set({ activePinId: pinId, activeAnchor: anchor, sidebarOpen: false }),

    closeDialog: () => set({ activePinId: null, activeAnchor: null }),

    setAnchor: (anchor) => set({ activeAnchor: anchor }),

    appendUserMessage: (pinId, content) =>
      set((s) => {
        const conv = s.conversations[pinId] ?? { pinId, messages: [] };
        return {
          conversations: {
            ...s.conversations,
            [pinId]: {
              ...conv,
              messages: [...conv.messages, { role: "user", content } as Message],
            },
          },
        };
      }),

    startAssistantMessage: (pinId) =>
      set((s) => {
        const conv = s.conversations[pinId] ?? { pinId, messages: [] };
        return {
          isStreaming: true,
          conversations: {
            ...s.conversations,
            [pinId]: {
              ...conv,
              messages: [
                ...conv.messages,
                { role: "assistant", content: "", streaming: true } as Message,
              ],
            },
          },
        };
      }),

    appendChunk: (pinId, text) =>
      set((s) => {
        const conv = s.conversations[pinId];
        if (!conv) return {};
        const messages = conv.messages.slice();
        const last = messages[messages.length - 1];
        if (!last || last.role !== "assistant" || !last.streaming) return {};
        messages[messages.length - 1] = {
          ...last,
          content: last.content + text,
        };
        return {
          conversations: {
            ...s.conversations,
            [pinId]: { ...conv, messages },
          },
        };
      }),

    finishStreaming: (pinId, error) =>
      set((s) => {
        const conv = s.conversations[pinId];
        if (!conv) return { isStreaming: false };
        const messages = conv.messages.slice();
        const last = messages[messages.length - 1];
        if (last && last.role === "assistant" && last.streaming) {
          messages[messages.length - 1] = {
            ...last,
            streaming: false,
            error,
          };
        }
        return {
          isStreaming: false,
          conversations: {
            ...s.conversations,
            [pinId]: { ...conv, messages },
          },
        };
      }),

    toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    closeSidebar: () => set({ sidebarOpen: false }),
    setSidebar: (open) => set({ sidebarOpen: open }),
    setLanguage: (lang) => set({ language: lang }),
  })),
);

let saveTimer: ReturnType<typeof setTimeout> | null = null;
useAppStore.subscribe(
  (s) => ({
    pins: s.pins,
    conversations: s.conversations,
    language: s.language,
    hydrated: s.hydrated,
  }),
  (snap) => {
    if (!snap.hydrated) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      savePersisted({
        pins: snap.pins,
        conversations: snap.conversations,
        language: snap.language,
      });
    }, 500);
  },
  {
    equalityFn: (a, b) =>
      a.pins === b.pins &&
      a.conversations === b.conversations &&
      a.language === b.language &&
      a.hydrated === b.hydrated,
  },
);
