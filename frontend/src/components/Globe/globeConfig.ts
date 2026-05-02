// Earth color texture only — bump map and night-sky removed for performance.
// On Intel-Iris-class GPUs (e.g. 2016 13" MBP), the bump shader and the
// secondary sky-sphere texture were a meaningful slice of the per-frame cost.
// The body radial-gradient gives us "deep space" for free.
export const EARTH_TEXTURE = "//unpkg.com/three-globe/example/img/earth-blue-marble.jpg";
export const ATMOSPHERE_COLOR = "#7eb1ff";
export const ATMOSPHERE_ALTITUDE = 0.14;
export const INITIAL_POV = { lat: 30, lng: 10, altitude: 2.2 };

// Cap renderer pixel ratio. On Retina (devicePixelRatio = 2) this cuts
// fragment-shader work to ~56% of native with little visible difference.
export const MAX_PIXEL_RATIO = 1.5;
