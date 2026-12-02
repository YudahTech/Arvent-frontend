import type { Metadata } from "next";
import { Suspense } from "react";

import DiscoverPage from "@/components/discover/DiscoverPage";

export const metadata: Metadata = {
  title: { absolute: "Discover Events | Arvent" },
  description: "Browse public events and find your next plan.",
};

// `?city=` is read in the browser (`useSearchParams`), so the page renders inside
// a Suspense boundary; the route's own loading.tsx is the fallback.
export default function Page() {
  return (
    <Suspense>
      <DiscoverPage />
    </Suspense>
  );
}
