"use client";

import { useEffect, useRef, useState } from "react";
import type { AssetCategory } from "@/lib/types";
import { cx } from "@/lib/format";
import { LISTING_PHOTOS, photoById } from "@/lib/photos";

/** Which stock photo pool stands in for a listing image of this category and scene. */
function stockPool(category: AssetCategory, scene: Scene): readonly string[] {
  if (scene === "living") return LISTING_PHOTOS.living;
  if (scene === "bedroom") return LISTING_PHOTOS.bedroom;
  if (scene === "kitchen") return LISTING_PHOTOS.kitchen;
  if (category === "land") return LISTING_PHOTOS.land;
  if (category === "industrial") return LISTING_PHOTOS.industrial;
  if (category === "commercial") return scene === "interior" ? LISTING_PHOTOS.commercialInterior : LISTING_PHOTOS.commercialExterior;
  if (category === "project") return scene === "interior" ? LISTING_PHOTOS.living : LISTING_PHOTOS.project;
  return scene === "interior" ? LISTING_PHOTOS.living : LISTING_PHOTOS.residentialExterior;
}

const PALETTES: Record<AssetCategory, [string, string, string]> = {
  residential: ["#ecdcbf", "#8fb09f", "#1f3d33"],
  rental: ["#e6dccb", "#9fb0bd", "#2c3a46"],
  commercial: ["#e9e2d4", "#8e8576", "#29251f"],
  land: ["#f1e3c3", "#c4a66a", "#5e4a22"],
  project: ["#f2e1bd", "#c49a52", "#4a3517"],
  industrial: ["#e7dfd3", "#9a92a6", "#363044"]
};

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Deterministic architectural illustration used in place of listing photography in the prototype.
 * Production renders publisher media from object storage (MinIO) via CDN.
 */
export type Scene = "exterior" | "living" | "bedroom" | "kitchen" | "interior" | "plan";

export const SCENE_LABEL: Record<Scene, [string, string]> = {
  exterior: ["Exterior", "বাহির"],
  living: ["Living & dining", "বসার ও খাবার ঘর"],
  bedroom: ["Master bedroom", "মাস্টার বেডরুম"],
  kitchen: ["Kitchen", "রান্নাঘর"],
  interior: ["Interior", "ভেতরের অংশ"],
  plan: ["Floor / site plan", "ফ্লোর / সাইট প্ল্যান"]
};

/** Scenes shown in the gallery for each category when the publisher has not uploaded real photos. */
export function scenesFor(category: AssetCategory): Scene[] {
  if (category === "land") return ["exterior", "plan"];
  if (category === "industrial" || category === "commercial") return ["exterior", "interior", "plan"];
  return ["exterior", "living", "bedroom", "kitchen", "plan"];
}

export const isPhoto = (src: string) => src.startsWith("data:image") || src.startsWith("blob:") || src.startsWith("https://");

/** Photo that shows a soft shimmer until it has loaded, then fades in. */
function FadeImg({ src, alt, lazy }: { src: string; alt: string; lazy?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true);
  }, [src]);
  return (
    <>
      {!loaded && <span aria-hidden className="pn-shimmer absolute inset-0" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={ref} src={src} alt={alt} loading={lazy ? "lazy" : undefined} onLoad={() => setLoaded(true)} className={cx("h-full w-full object-cover transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0")} />
    </>
  );
}

export function PropertyVisual({ category, seed, className, label, scene = "exterior", eager }: { category: AssetCategory; seed: string; className?: string; label?: string; scene?: Scene; eager?: boolean }) {
  if (isPhoto(seed)) {
    return (
      <div className={cx("relative overflow-hidden bg-ink-100", className)}>
        <FadeImg src={seed} alt={label ?? `${category} property photo`} />
      </div>
    );
  }
  if (scene !== "plan") {
    const pool = stockPool(category, scene);
    const src = photoById(pool[hash(seed) % pool.length]);
    return (
      <div className={cx("relative overflow-hidden bg-ink-100", className)}>
        <FadeImg src={src} alt={label ?? `${category} property photo`} lazy={!eager} />
      </div>
    );
  }
  if (scene === "plan") return <SceneVisual category={category} seed={seed} className={className} label={label} scene={scene} />;
  const [bg, mid, dark] = PALETTES[category];
  const h = hash(seed);
  const towers = 3 + (h % 3);
  const sunX = 20 + (h % 60);
  return (
    <div className={cx("relative overflow-hidden", className)} role="img" aria-label={label ?? `${category} property illustration`}>
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <linearGradient id={`sky-${seed}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={bg} />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill={`url(#sky-${seed})`} />
        <circle cx={sunX * 3.2} cy="42" r="18" fill="#fff" opacity="0.7" />
        {category === "land" ? (
          <g>
            <path d="M0 140 Q80 120 160 135 T320 128 V200 H0Z" fill={mid} opacity="0.55" />
            <path d="M0 160 Q90 145 180 158 T320 150 V200 H0Z" fill={mid} />
            <rect x={60 + (h % 80)} y="120" width="120" height="50" fill="none" stroke={dark} strokeDasharray="5 4" strokeWidth="2" transform="skewX(-18)" />
            <line x1="0" x2="320" y1="185" y2="178" stroke="#fff" strokeWidth="6" opacity="0.8" />
            {Array.from({ length: 5 }).map((_, i) => (
              <circle key={i} cx={30 + i * 62 + (h % 17)} cy={128 - (i % 2) * 6} r={9 + (i % 3) * 2} fill={dark} opacity="0.35" />
            ))}
          </g>
        ) : category === "industrial" ? (
          <g>
            <rect x="0" y="170" width="320" height="30" fill={mid} opacity="0.5" />
            <path d="M30 170 V110 L80 90 V110 L130 90 V110 L180 90 V170Z" fill={dark} opacity="0.85" />
            <rect x="190" y="120" width="110" height="50" fill={mid} />
            {Array.from({ length: 4 }).map((_, i) => (
              <rect key={i} x={198 + i * 26} y="140" width="18" height="30" fill={dark} opacity="0.55" />
            ))}
            <rect x="150" y="60" width="10" height="40" fill={dark} />
            <circle cx="160" cy="50" r="8" fill="#fff" opacity="0.6" />
          </g>
        ) : (
          <g>
            <rect x="0" y="176" width="320" height="24" fill={mid} opacity="0.4" />
            {Array.from({ length: towers }).map((_, i) => {
              const w = 46 + ((h >>> i) % 22);
              const x = 18 + i * (300 / towers);
              const top = 40 + ((h >>> (i + 2)) % 70);
              return (
                <g key={i}>
                  <rect x={x} y={top} width={w} height={176 - top} fill={i % 2 ? dark : mid} opacity={i % 2 ? 0.92 : 1} rx="2" />
                  {Array.from({ length: Math.floor((176 - top - 14) / 14) }).map((__, r) => (
                    <g key={r}>
                      <rect x={x + 7} y={top + 10 + r * 14} width={w / 2 - 10} height="6" fill="#fff" opacity={((r + i + h) % 4) === 0 ? 0.9 : 0.35} />
                      <rect x={x + w / 2 + 3} y={top + 10 + r * 14} width={w / 2 - 10} height="6" fill="#fff" opacity={((r + i) % 3) === 0 ? 0.85 : 0.3} />
                    </g>
                  ))}
                </g>
              );
            })}
            {category === "project" && <path d="M250 30 V80 M250 30 H300 M296 30 V46" stroke={dark} strokeWidth="3" fill="none" />}
          </g>
        )}
      </svg>
    </div>
  );
}

function SceneVisual({ category, seed, className, label, scene }: { category: AssetCategory; seed: string; className?: string; label?: string; scene: Scene }) {
  const [bg, mid, dark] = PALETTES[category];
  const h = hash(seed + scene);
  const wall = ["#f4efe6", "#eef1f4", "#f1ede8", "#eaf0ec"][h % 4];
  const floor = ["#c9a77c", "#b99470", "#d8c3a2", "#a7a29a"][(h >>> 3) % 4];
  const accent = [mid, "#d9a332", "#7fa9d6", "#c97b63"][(h >>> 5) % 4];
  const aria = label ?? `${category} ${scene} illustration`;
  return (
    <div className={cx("relative overflow-hidden", className)} role="img" aria-label={aria}>
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        {scene === "plan" ? (
          <g>
            <rect width="320" height="200" fill="#f8fafc" />
            {Array.from({ length: 16 }).map((_, i) => (
              <line key={`v${i}`} x1={i * 20} x2={i * 20} y1="0" y2="200" stroke="#e6ebf1" strokeWidth="1" />
            ))}
            {Array.from({ length: 10 }).map((_, i) => (
              <line key={`h${i}`} x1="0" x2="320" y1={i * 20} y2={i * 20} stroke="#e6ebf1" strokeWidth="1" />
            ))}
            {category === "land" ? (
              <g>
                <path d={`M60 40 L${250 + (h % 30)} 30 L270 170 L50 160Z`} fill={bg} stroke={dark} strokeWidth="3" />
                <text x="150" y="105" textAnchor="middle" fontSize="12" fill={dark} fontWeight="600">PLOT</text>
                <rect x="0" y="176" width="320" height="16" fill="#d3dbe5" />
                <text x="160" y="188" textAnchor="middle" fontSize="9" fill="#536781">ACCESS ROAD</text>
                <path d="M290 20 l6 14 l-6 -4 l-6 4z" fill={dark} />
                <text x="290" y="46" textAnchor="middle" fontSize="8" fill={dark}>N</text>
              </g>
            ) : (
              <g fill="none" stroke={dark} strokeWidth="3">
                <rect x="30" y="25" width="260" height="150" fill="#fff" />
                <line x1="150" y1="25" x2="150" y2="110" />
                <line x1="30" y1="110" x2="230" y2="110" />
                <line x1="230" y1="25" x2="230" y2="175" />
                <line x1="90" y1="110" x2="90" y2="175" />
                <g fontSize="9" fill={dark} stroke="none" fontWeight="600">
                  <text x="90" y="70" textAnchor="middle">{category === "industrial" ? "BAY 1" : category === "commercial" ? "OPEN OFFICE" : "BED 1"}</text>
                  <text x="190" y="70" textAnchor="middle">{category === "industrial" ? "BAY 2" : category === "commercial" ? "MEETING" : "BED 2"}</text>
                  <text x="160" y="145" textAnchor="middle">{category === "industrial" ? "LOADING" : category === "commercial" ? "RECEPTION" : "LIVING / DINING"}</text>
                  <text x="60" y="145" textAnchor="middle">{category === "industrial" ? "OFFICE" : "KITCHEN"}</text>
                  <text x="260" y="100" textAnchor="middle">{category === "industrial" ? "DOCK" : "BALC."}</text>
                </g>
                <path d="M150 110 a14 14 0 0 1 14 -14" strokeWidth="1.5" />
                <path d="M90 140 a12 12 0 0 1 12 -12" strokeWidth="1.5" />
              </g>
            )}
          </g>
        ) : scene === "interior" ? (
          category === "industrial" ? (
            <g>
              <rect width="320" height="200" fill="#e9e7ef" />
              <path d="M0 0 L160 40 L320 0 V30 L160 70 L0 30Z" fill="#d6d2e2" />
              {Array.from({ length: 6 }).map((_, i) => (
                <line key={i} x1={20 + i * 56} x2={20 + i * 56} y1="40" y2="170" stroke="#b7b1cc" strokeWidth="4" />
              ))}
              <rect x="0" y="160" width="320" height="40" fill="#b6b9be" />
              {Array.from({ length: 4 }).map((_, i) => (
                <g key={i}>
                  <rect x={30 + i * 72} y={110} width="50" height="50" fill={accent} opacity="0.75" />
                  <rect x={30 + i * 72} y={85} width="50" height="25" fill={dark} opacity="0.5" />
                </g>
              ))}
              <rect x="250" y="60" width="60" height="100" fill="#8d85ad" opacity="0.5" />
            </g>
          ) : (
            <g>
              <rect width="320" height="200" fill={wall} />
              <rect x="0" y="150" width="320" height="50" fill="#9aa3ad" opacity="0.5" />
              <rect x="20" y="30" width="180" height="90" fill="#cfe3f3" stroke="#fff" strokeWidth="5" />
              <line x1="80" x2="80" y1="30" y2="120" stroke="#fff" strokeWidth="4" />
              <line x1="140" x2="140" y1="30" y2="120" stroke="#fff" strokeWidth="4" />
              {Array.from({ length: 3 }).map((_, i) => (
                <g key={i}>
                  <rect x={30 + i * 90} y="125" width="70" height="8" fill={dark} opacity="0.8" />
                  <rect x={40 + i * 90} y="105" width="22" height="16" fill="#1d2939" opacity="0.8" />
                  <rect x={38 + i * 90} y="133" width="4" height="25" fill={dark} />
                  <rect x={88 + i * 90} y="133" width="4" height="25" fill={dark} />
                </g>
              ))}
              <circle cx="275" cy="70" r="18" fill={accent} opacity="0.6" />
              <rect x="268" y="88" width="14" height="40" fill={dark} opacity="0.5" />
            </g>
          )
        ) : (
          <g>
            <rect width="320" height="200" fill={wall} />
            <path d="M0 150 L320 150 L320 200 L0 200Z" fill={floor} />
            {Array.from({ length: 8 }).map((_, i) => (
              <line key={i} x1={i * 45} x2={i * 45 - 30} y1="150" y2="200" stroke="#000" opacity="0.06" />
            ))}
            <rect x={scene === "kitchen" ? 210 : 200} y="28" width="90" height="80" fill="#d6e9f5" stroke="#fff" strokeWidth="5" />
            <line x1={scene === "kitchen" ? 255 : 245} x2={scene === "kitchen" ? 255 : 245} y1="28" y2="108" stroke="#fff" strokeWidth="4" />
            {scene === "living" && (
              <g>
                <rect x="25" y="112" width="120" height="34" rx="8" fill={accent} />
                <rect x="25" y="96" width="120" height="22" rx="8" fill={accent} opacity="0.8" />
                <rect x="20" y="108" width="12" height="38" rx="5" fill={dark} opacity="0.5" />
                <rect x="138" y="108" width="12" height="38" rx="5" fill={dark} opacity="0.5" />
                <rect x="60" y="160" width="70" height="10" rx="3" fill={dark} opacity="0.55" />
                <rect x="45" y="40" width="70" height="45" fill="#fff" stroke={dark} strokeWidth="2" />
                <path d="M50 80 L70 60 L85 72 L100 55 L110 80Z" fill={mid} />
                <circle cx="180" cy="130" r="14" fill="#5a8f5a" opacity="0.8" />
                <rect x="175" y="140" width="10" height="12" fill={dark} opacity="0.6" />
              </g>
            )}
            {scene === "bedroom" && (
              <g>
                <rect x="30" y="60" width="16" height="90" fill={dark} opacity="0.7" />
                <rect x="40" y="105" width="140" height="40" rx="4" fill="#fff" />
                <rect x="40" y="118" width="140" height="27" rx="4" fill={accent} opacity="0.85" />
                <rect x="50" y="96" width="34" height="14" rx="5" fill="#fff" stroke="#e1e5ea" />
                <rect x="90" y="96" width="34" height="14" rx="5" fill="#fff" stroke="#e1e5ea" />
                <rect x="185" y="115" width="22" height="30" fill={dark} opacity="0.5" />
                <circle cx="196" cy="102" r="8" fill="#f5d48a" />
              </g>
            )}
            {scene === "kitchen" && (
              <g>
                <rect x="15" y="110" width="180" height="40" fill="#fff" stroke="#d3dbe5" />
                <rect x="15" y="104" width="180" height="8" fill={dark} opacity="0.7" />
                {Array.from({ length: 4 }).map((_, i) => (
                  <rect key={i} x={20 + i * 44} y="118" width="38" height="26" fill={accent} opacity="0.35" />
                ))}
                <rect x="15" y="30" width="180" height="40" fill="#fff" stroke="#d3dbe5" />
                {Array.from({ length: 4 }).map((_, i) => (
                  <rect key={i} x={20 + i * 44} y="35" width="38" height="30" fill={accent} opacity="0.25" />
                ))}
                <rect x="70" y="92" width="30" height="12" rx="3" fill="#1d2939" opacity="0.7" />
                <circle cx="140" cy="98" r="6" fill="#9aa3ad" />
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}
