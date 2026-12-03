"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { dashById } from "@/lib/dashboards";
import { DASHBOARD_COMPONENTS } from "@/components/dashboards";
import { AccessDenied, DashHeader } from "@/components/workspace/Shell";

export default function DashboardPage() {
  const { dash } = useParams<{ dash: string }>();
  const { persona, ready, b } = useStore();
  const def = dashById(dash);
  const Comp = DASHBOARD_COMPONENTS[dash];
  if (!ready) return <p className="text-sm text-ink-600" role="status">{b("Loading workspace…", "ওয়ার্কস্পেস লোড হচ্ছে…")}</p>;
  if (!def || !Comp)
    return (
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-card">
        <h1 className="text-xl font-semibold text-ink-900">{b("Dashboard not found", "ড্যাশবোর্ড পাওয়া যায়নি")}</h1>
        <Link href={`/workspace/${persona.home}`} className="mt-4 inline-block rounded-full bg-ink-950 px-4 py-2 text-sm font-semibold text-white">
          {b("Go to my dashboard", "আমার ড্যাশবোর্ডে যান")}
        </Link>
      </div>
    );
  if (!persona.dashboards.includes(dash)) return <AccessDenied dashId={dash} />;
  return (
    <>
      <DashHeader def={def} />
      <Comp />
    </>
  );
}
