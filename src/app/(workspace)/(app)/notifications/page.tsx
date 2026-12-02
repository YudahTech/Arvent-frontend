import type { Metadata } from "next";

import NotificationsPage from "@/components/home/NotificationsPage";

export const metadata: Metadata = {
  title: { absolute: "Notifications | Arvent" },
  robots: { index: false },
};

export default function Page() {
  return <NotificationsPage />;
}
