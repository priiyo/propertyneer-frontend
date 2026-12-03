"use client";

import { useEffect } from "react";
import { useMotion } from "./motion";

/** The four page tones the home background moves between. */
export const TONES = {
  ivory: "#f5f2ec",
  green: "#edf3ee",
  gold: "#f7f0e1",
  blue: "#edf1f6"
} as const;

export type Tone = keyof typeof TONES;

/**
 * Background shift: the page background eases (1.4s) to the tone of the section crossing the middle of
 * the viewport. With reduced motion the colour changes without a transition. Restores the canvas on leave.
 */
export function SceneBackdrop({ tone }: { tone: Tone }) {
  const { still } = useMotion();
  useEffect(() => {
    const body = document.body;
    body.style.transition = still ? "none" : "background-color 1.4s ease";
    body.style.backgroundColor = TONES[tone];
  }, [tone, still]);
  useEffect(
    () => () => {
      document.body.style.backgroundColor = "";
      document.body.style.transition = "";
    },
    []
  );
  return null;
}
