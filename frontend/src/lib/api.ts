export type GeocodeResponse = {
  placeName?: string;
  country?: string;
  region?: string;
};

export async function fetchGeocode(lat: number, lng: number): Promise<GeocodeResponse> {
  try {
    const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
    if (!res.ok) return {};
    return (await res.json()) as GeocodeResponse;
  } catch {
    return {};
  }
}
