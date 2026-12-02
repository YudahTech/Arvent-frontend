import type { Metadata } from "next";

import ArchivedEventsPage from "@/components/home/ArchivedEventsPage";

export const metadata: Metadata = {
  title: { absolute: "Archived events | Arvent" },
  robots: { index: false },
};

export default function Page() {
  return <ArchivedEventsPage />;
}
