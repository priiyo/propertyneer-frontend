"use client";

import { Suspense } from "react";
import { ListingWizard } from "@/components/workflows/ListingWizard";

export default function NewListingPage() {
  return (
    <Suspense fallback={<p className="text-sm text-ink-600" role="status">Loading…</p>}>
      <ListingWizard />
    </Suspense>
  );
}
