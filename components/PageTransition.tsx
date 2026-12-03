"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect } from "react";

/** Set after the first page has mounted, so the very first load renders visible without a fade. */
let hydrated = false;

/** Route change transition: quick fade with an 8px rise (0.4s). Used by app router template.tsx files. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const animate = hydrated && !reduced;
  useEffect(() => {
    hydrated = true;
  }, []);
  return (
    <motion.div initial={animate ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
