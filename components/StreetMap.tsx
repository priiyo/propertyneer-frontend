"use client";

import { useEffect, useRef } from "react";
import type * as Leaflet from "leaflet";
import type { Listing } from "@/lib/types";

/** Same public-precision rule as the marketplace (FR-SRC-010): approximate pins snapped to a ~1 km grid. */
function displayCoords(l: Listing) {
  if (l.precision === "exact") return { lat: l.lat, lng: l.lng };
  return { lat: Math.round(l.lat * 100) / 100 + 0.004, lng: Math.round(l.lng * 100) / 100 - 0.003 };
}

/**
 * OpenStreetMap basemap (Leaflet). Approximate listings are drawn as a ~1 km dashed circle around the
 * snapped public coordinate; exact listings get a pin. Calls onFail if tiles cannot load, so the caller
 * can fall back to the offline schematic map.
 */
export function StreetMap({
  listings,
  selectedId,
  onSelect,
  onFail,
  view,
  label,
  pins
}: {
  listings: Listing[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onFail: () => void;
  view: "dhaka" | "bd";
  label: string;
  /**
   * Home-page "pin mode": every listing is a pin (approximate ones at their snapped public point), pins
   * stay hidden until `reveal`, then drop in one by one (160ms stagger) with a pulse ring. Hover and
   * selection are shown by toggling classes, so markers are not redrawn (and do not re-drop) on hover.
   */
  pins?: { hoveredId: string | null; onHover: (id: string | null) => void; reveal: boolean };
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const LRef = useRef<typeof Leaflet | null>(null);
  const cb = useRef({ onSelect, onFail, onHover: pins?.onHover });
  cb.current = { onSelect, onFail, onHover: pins?.onHover };
  const markers = useRef(new Map<string, Leaflet.Marker>());
  const dropped = useRef(false);
  const pinMode = !!pins;
  const reveal = pins?.reveal ?? true;

  // Create the map once
  useEffect(() => {
    let cancelled = false;
    let errors = 0;
    let loaded = 0;
    let failTimer: ReturnType<typeof setTimeout> | undefined;
    import("leaflet").then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      if (cancelled || !el.current || mapRef.current) return;
      LRef.current = L;
      const map = L.map(el.current, { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView([23.79, 90.41], 12);
      const tiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        subdomains: "abc",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
      });
      tiles.on("tileload", () => {
        loaded += 1;
      });
      tiles.on("tileerror", () => {
        errors += 1;
        if (errors >= 4 && loaded === 0 && !cancelled) {
          cancelled = true;
          setTimeout(() => cb.current.onFail(), 0);
        }
      });
      tiles.addTo(map);
      map.on("click", () => cb.current.onSelect(""));
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      failTimer = setTimeout(() => {
        if (!cancelled && loaded === 0 && errors > 0) cb.current.onFail();
      }, 6000);
      draw();
    });
    return () => {
      cancelled = true;
      if (failTimer) clearTimeout(failTimer);
      mapRef.current?.stop();
      mapRef.current?.off();
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drawPins = () => {
    const L = LRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    markers.current.clear();
    const pts: [number, number][] = listings.map((l) => {
      const c = displayCoords(l);
      return [c.lat, c.lng];
    });
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 14, animate: false });
    else if (pts.length === 1) map.setView(pts[0], 14, { animate: false });
    if (!reveal) return;
    const animate = !dropped.current;
    dropped.current = true;
    listings.forEach((l, i) => {
      const color = "#1f5e48";
      const dot = l.sponsored ? "#d8b97a" : "#fff";
      const title = `${l.id} · ${l.title}`;
      const icon = L.divIcon({
        className: "",
        iconSize: [30, 40],
        iconAnchor: [15, 38],
        html: `<div class="pn-pin${animate ? " pn-pin-drop" : ""}${l.precision === "approximate" ? " is-approx" : ""}" style="--d:${i * 160}ms"><span class="pn-pin-pulse" style="border-color:${color}"></span><svg width="30" height="40" viewBox="-15 -38 30 40" aria-hidden="true"><path class="pn-pin-body" d="M0 0 C-10 -12 -12 -18 -12 -24 A12 12 0 1 1 12 -24 C12 -18 10 -12 0 0Z" fill="${color}" stroke="#fff" stroke-width="2.5"/><circle class="pn-pin-dot" cy="-24" r="4.5" fill="${dot}"/></svg></div>`
      });
      const m = L.marker(pts[i], { icon, title, keyboard: true, riseOnHover: true })
        .bindTooltip(title)
        .on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          cb.current.onSelect(l.id);
        })
        .on("mouseover", () => cb.current.onHover?.(l.id))
        .on("mouseout", () => cb.current.onHover?.(null))
        .addTo(layer);
      markers.current.set(l.id, m);
    });
    paint();
  };

  /** Pin mode: reflect hover / selection on existing markers. */
  const paint = () => {
    markers.current.forEach((m, id) => {
      const el = m.getElement()?.querySelector(".pn-pin");
      if (!el) return;
      const hot = id === pins?.hoveredId;
      const sel = id === selectedId;
      el.classList.toggle("is-hot", hot);
      el.classList.toggle("is-sel", sel);
      m.setZIndexOffset(hot ? 1000 : sel ? 900 : 0);
    });
  };

  const draw = () => {
    if (pinMode) return drawPins();
    const L = LRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    const pts: [number, number][] = [];
    listings.forEach((l) => {
      const c = displayCoords(l);
      pts.push([c.lat, c.lng]);
      const color = l.id === selectedId ? "#c49a52" : "#1f5e48";
      const dot = l.sponsored ? "#d8b97a" : "#fff";
      const sel = l.id === selectedId;
      const title = `${l.id} · ${l.title}`;
      if (l.precision === "approximate") {
        L.circle([c.lat, c.lng], { radius: 600, color, weight: sel ? 3 : 2, dashArray: "5 4", fillColor: color, fillOpacity: sel ? 0.35 : 0.15 })
          .bindTooltip(title)
          .on("click", (e) => {
            L.DomEvent.stopPropagation(e);
            cb.current.onSelect(l.id);
          })
          .addTo(layer);
      } else {
        const icon = L.divIcon({
          className: "",
          iconSize: [28, 36],
          iconAnchor: [14, 34],
          html: `<svg width="28" height="36" viewBox="-14 -34 28 36" aria-hidden="true"><path d="M0 0 C-10 -12 -12 -18 -12 -22 A12 12 0 1 1 12 -22 C12 -18 10 -12 0 0Z" fill="${color}" stroke="${sel ? "#11100e" : "#fff"}" stroke-width="2.5"/><circle cy="-22" r="4.5" fill="${sel ? "#fff" : dot}"/></svg>`
        });
        L.marker([c.lat, c.lng], { icon, title, keyboard: true })
          .bindTooltip(title)
          .on("click", (e) => {
            L.DomEvent.stopPropagation(e);
            cb.current.onSelect(l.id);
          })
          .addTo(layer);
      }
    });
    if (pts.length === 1) map.setView(pts[0], 14, { animate: false });
    else if (pts.length > 1) {
      const inDhaka = pts.filter(([la, ln]) => la > 23.6 && la < 23.95 && ln > 90.3 && ln < 90.6);
      const focus = view === "dhaka" && inDhaka.length ? inDhaka : pts;
      map.fitBounds(L.latLngBounds(focus), { padding: [40, 40], maxZoom: 14, animate: false });
    }
  };

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, pinMode ? [listings, view, reveal] : [listings, selectedId, view]);

  useEffect(() => {
    if (pinMode) paint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins?.hoveredId, selectedId]);

  return <div ref={el} role="region" aria-label={label} className={pinMode ? "isolate z-0 h-full min-h-[420px] w-full bg-[#eef3f1]" : "isolate z-0 h-[420px] w-full bg-[#eef3f1] sm:h-[520px]"} />;
}
