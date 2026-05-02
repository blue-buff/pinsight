import type { Conversation, Language, Pin } from "../types";

const KEY = "aimap.state.v1";

type Persisted = {
  pins: Pin[];
  conversations: Record<string, Conversation>;
  language?: Language;
};

const VALID_LANGS: Language[] = ["auto", "en", "zh"];

export function loadPersisted(): Persisted | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Persisted;
    if (!Array.isArray(parsed.pins) || typeof parsed.conversations !== "object" || parsed.conversations === null) {
      return null;
    }
    return {
      pins: parsed.pins,
      conversations: parsed.conversations,
      language: parsed.language && VALID_LANGS.includes(parsed.language) ? parsed.language : "auto",
    };
  } catch {
    return null;
  }
}

export function savePersisted(state: Persisted): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // quota / private mode — silently skip
  }
}
