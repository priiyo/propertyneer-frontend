"use client";

import { useEffect, useRef } from "react";
import type * as Leaflet from "leaflet";
import type { Listing } from "@/lib/types";

import { displayCoords } from "@/lib/geo";

/**
 * OpenStreetMap basemap (Leaflet). Every listing is a fixed-size pin (it never grows when zooming); approximate
 * listings get a dashed pin with a small dashed ring at their locality point (FR-SRC-010), exact listings a solid pin.
 * Fully mouse driven: drag to pan, wheel / double-click / +/- to zoom, click a pin to select, "fit" button to reset. Calls onFail if tiles cannot load, so the caller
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
  const fitRef = useRef<() => void>(() => undefined);
  const reveal = pins?.reveal ?? true;

  // Create the map once
  useEffect(() => {
    let cancelled = false;
    let errors = 0;
    let loaded = 0;
    let failTimer: ReturnType<typeof setTimeout> | undefined;
    let ro: ResizeObserver | undefined;
    import("leaflet").then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      if (cancelled || !el.current || mapRef.current) return;
      LRef.current = L;
      const map = L.map(el.current, {
        zoomControl: true,
        scrollWheelZoom: true,
        wheelPxPerZoomLevel: 90,
        wheelDebounceTime: 30,
        doubleClickZoom: true,
        dragging: true,
        boxZoom: true,
        keyboard: true,
        minZoom: 6,
        attributionControl: true
      }).setView([23.79, 90.41], 12);
      // "Fit all results" button under the +/- zoom control
      const Fit = L.Control.extend({
        onAdd: () => {
          const bar = L.DomUtil.create("div", "leaflet-bar leaflet-control");
          const btn = L.DomUtil.create("a", "pn-map-fit", bar) as HTMLAnchorElement;
          btn.href = "#";
          btn.title = "Show all results";
          btn.setAttribute("role", "button");
          btn.setAttribute("aria-label", "Show all results");
          btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
          L.DomEvent.disableClickPropagation(bar);
          L.DomEvent.on(btn, "click", (ev) => {
            L.DomEvent.preventDefault(ev);
            fitRef.current();
          });
          return bar;
        }
      });
      new Fit({ position: "topleft" }).addTo(map);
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
      // Keep Leaflet's idea of the container size in sync (the box can resize after mount: reveal
      // animation, grid layout, window resize). A stale size puts pins at the wrong place.
      ro = new ResizeObserver(() => map.invalidateSize({ animate: false }));
      ro.observe(el.current);
      drawMarkers();
      fit();
    });
    return () => {
      cancelled = true;
      ro?.disconnect();
      if (failTimer) clearTimeout(failTimer);
      mapRef.current?.stop();
      mapRef.current?.off();
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const points = (): [number, number][] =>
    listings.map((l) => {
      const c = displayCoords(l);
      return [c.lat, c.lng];
    });

  /** Frame all results. Runs only when the result set / region changes or the "fit" button is pressed, never on zoom or select. */
  const fit = () => {
    const L = LRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    map.invalidateSize({ animate: false });
    const pts = points();
    if (pts.length === 1) return void map.setView(pts[0], 15, { animate: false });
    if (!pts.length) return;
    const inDhaka = pts.filter(([la, ln]) => la > 23.6 && la < 23.95 && ln > 90.3 && ln < 90.6);
    const focus = !pinMode && view === "dhaka" && inDhaka.length ? inDhaka : pts;
    map.fitBounds(L.latLngBounds(focus), { padding: pinMode ? [50, 50] : [40, 40], maxZoom: 15, animate: false });
  };
  fitRef.current = fit;

  /** Pin SVG. Tip of the pin is at the anchor, so the point on the map is exactly the listing coordinate. */
  const pinHtml = (l: Listing, i: number, animate: boolean) =>
    `<div class="pn-pin${pinMode ? "" : " pn-pin-still"}${animate ? " pn-pin-drop" : ""}${l.precision === "approximate" ? " is-approx" : ""}" style="--d:${i * 160}ms">${
      l.precision === "approximate" ? '<span class="pn-pin-area"></span>' : ""
    }<span class="pn-pin-pulse"></span><svg width="30" height="40" viewBox="-15 -38 30 40" aria-hidden="true"><path class="pn-pin-body" d="M0 0 C-10 -12 -12 -18 -12 -24 A12 12 0 1 1 12 -24 C12 -18 10 -12 0 0Z" fill="#1f5e48" stroke="#fff" stroke-width="2.5"/><circle class="pn-pin-dot" cy="-24" r="4.5" fill="${l.sponsored ? "#d8b97a" : "#fff"}"/></svg></div>`;

  const drawMarkers = () => {
    const L = LRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    markers.current.clear();
    if (!reveal) return;
    const animate = pinMode && !dropped.current;
    if (pinMode) dropped.current = true;
    const pts = points();
    listings.forEach((l, i) => {
      const title = `${l.id} · ${l.title}${l.precision === "approximate" ? " (approximate area)" : ""}`;
      const icon = L.divIcon({ className: "pn-pin-icon", iconSize: [30, 40], iconAnchor: [15, 38], tooltipAnchor: [0, -34], html: pinHtml(l, i, animate) });
      const m = L.marker(pts[i], { icon, title, keyboard: true, riseOnHover: true })
        .bindTooltip(title, { direction: "top" })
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

  /** Reflect hover / selection on existing markers (no redraw, no re-fit, zoom stays where the user left it). */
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

  // Result set / region changed: redraw pins and frame them. Keyed on ids (not the array identity), so a parent
  // re-render (e.g. selecting a pin) never resets the user's zoom / pan.
  const resultKey = listings.map((l) => `${l.id}:${l.precision}`).join(",");
  useEffect(() => {
    drawMarkers();
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultKey, view]);

  // Home page: pins appear when the section scrolls into view
  useEffect(() => {
    if (pinMode) drawMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal]);

  // Hover / selection: restyle only; bring the selected pin into view if it is off-screen
  useEffect(() => {
    paint();
    const map = mapRef.current;
    const m = selectedId ? markers.current.get(selectedId) : undefined;
    if (map && m && !map.getBounds().pad(-0.1).contains(m.getLatLng())) map.panTo(m.getLatLng());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins?.hoveredId, selectedId]);

  return <div ref={el} role="region" aria-label={label} className={pinMode ? "pn-map isolate z-0 h-full min-h-[420px] w-full bg-[#eef3f1]" : "pn-map isolate z-0 h-[420px] w-full bg-[#eef3f1] sm:h-[520px]"} />;
}
