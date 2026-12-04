import type { Listing } from "@/lib/types";
import { LOCALITIES } from "@/lib/mock-data";

/** Small deterministic hash so each listing gets a stable spread inside its locality. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Public map position (FR-SRC-010).
 * - "exact": the publisher's real coordinate, unchanged.
 * - "approximate": the exact point is never used. The pin sits at the centre of the listing's own
 *   locality (Gulshan, Uttara...), spread by up to ~250 m so several listings in one area do not stack.
 *   If the locality is unknown, fall back to a ~1 km grid snap of the coordinate.
 */
export function displayCoords(l: Pick<Listing, "id" | "lat" | "lng" | "precision" | "area">): { lat: number; lng: number } {
  if (l.precision === "exact") return { lat: l.lat, lng: l.lng };
  const loc = LOCALITIES.find((x) => x.area === l.area);
  if (!loc) return { lat: Math.round(l.lat * 100) / 100, lng: Math.round(l.lng * 100) / 100 };
  const h = hash(l.id || l.area);
  const angle = ((h % 360) * Math.PI) / 180;
  const r = 0.0008 + ((h >> 9) % 100) / 100000 * 1.6; // 0.0008 .. 0.0024 deg (~90 m .. ~260 m)
  return { lat: loc.lat + r * Math.sin(angle), lng: loc.lng + r * Math.cos(angle) };
}
