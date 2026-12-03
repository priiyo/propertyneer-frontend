import { PageTransition } from "@/components/PageTransition";

/** Re-mounts on every navigation inside this segment, giving each route a subtle fade-in. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
