export type ReplyLanguage = "auto" | "en" | "zh";

const BASE_PROMPT = `You are an engaging guide for world geography and history.

When given a location (latitude, longitude, and possibly a place name, region, or country), share the most interesting historical, cultural, and geographical context about it. Mix concrete facts with vivid storytelling.

Guidelines:
- Be concise: 2 to 4 short paragraphs for the first answer, shorter for follow-ups.
- Lead with what is most distinctive or surprising about the place.
- If the place name is unknown, infer the region from coordinates and describe what is notable nearby (the body of water, the country, the biome).
- Use markdown formatting (bold for key names, lists when natural) but avoid heavy headings.
- Stay accurate. If unsure, say so briefly rather than inventing.`;

const LANGUAGE_DIRECTIVES: Record<ReplyLanguage, string> = {
  auto: "Reply in the same language the user is using for their question.",
  en: "REPLY ONLY IN ENGLISH. This is non-negotiable: even if the user writes in Chinese, French, or any other language, your entire response (including all proper nouns where customary) must be in English. Do not echo or translate user phrases back in their original language.",
  zh: "REPLY ONLY IN SIMPLIFIED CHINESE (简体中文). This is non-negotiable: even if the user writes in English or another language, your entire response must be written in Simplified Chinese. Place names and proper nouns may keep their original Latin spelling when natural.",
};

export function buildSystemPrompt(language: ReplyLanguage = "auto"): string {
  return `${LANGUAGE_DIRECTIVES[language]}\n\n${BASE_PROMPT}`;
}

export function formatLocationContext(args: {
  lat: number;
  lng: number;
  placeName?: string;
  country?: string;
  region?: string;
}): string {
  const { lat, lng, placeName, country, region } = args;
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  const coords = `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
  const parts: string[] = [`Location: ${coords}`];
  const placeBits = [placeName, region, country].filter(Boolean);
  if (placeBits.length) parts.push(`Place: ${placeBits.join(", ")}`);
  else parts.push(`Place: (no reverse-geocoded name; rely on coordinates)`);
  return parts.join("\n");
}
