"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";

export default function WorkspaceIndex() {
  const { persona, ready, b } = useStore();
  const router = useRouter();
  useEffect(() => {
    if (ready) router.replace(`/workspace/${persona.home}`);
  }, [ready, persona.home, router]);
  return <p className="p-8 text-sm text-ink-600" role="status">{b("Opening your dashboard…", "আপনার ড্যাশবোর্ড খোলা হচ্ছে…")}</p>;
}
