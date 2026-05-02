import { TTLCache } from "./cache.js";

export type GeocodeResult = {
  placeName?: string;
  country?: string;
  region?: string;
  raw?: unknown;
};

const cache = new TTLCache<GeocodeResult>(24 * 60 * 60 * 1000);

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse";

export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const url = `${NOMINATIM_URL}?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10&accept-language=en`;
  const result: GeocodeResult = {};
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "AIMAP/0.1 (https://github.com/aimap; educational)",
        "Accept": "application/json",
      },
    });
    if (!res.ok) {
      cache.set(key, result);
      return result;
    }
    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string>;
    };
    const addr = data.address ?? {};
    const region =
      addr.state ||
      addr.region ||
      addr.county ||
      addr.province ||
      addr.state_district;
    const placeName =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.hamlet ||
      addr.suburb ||
      addr.municipality ||
      data.display_name?.split(",")[0]?.trim();
    if (placeName) result.placeName = placeName;
    if (region) result.region = region;
    if (addr.country) result.country = addr.country;
  } catch {
    // network/parse failures degrade gracefully — lat/lng still works
  }
  cache.set(key, result);
  return result;
}
