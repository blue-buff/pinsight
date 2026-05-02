export type Pin = {
  id: string;
  lat: number;
  lng: number;
  placeName?: string;
  country?: string;
  region?: string;
  createdAt: number;
};

export type Message = {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  error?: string;
};

export type Conversation = {
  pinId: string;
  messages: Message[];
};

export type Anchor = { x: number; y: number };

export type Language = "auto" | "en" | "zh";
